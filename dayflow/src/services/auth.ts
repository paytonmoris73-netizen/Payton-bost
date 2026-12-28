import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { firebase } from './firebase';

function auth() {
  if (!firebase) throw new Error('Firebase isn’t configured yet. See the README to add your keys.');
  return firebase.auth;
}

export async function signUp(name: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth(), email.trim(), password);
  if (name.trim()) await updateProfile(user, { displayName: name.trim() });
}

export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth(), email.trim(), password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth(), email.trim());
export const logOut = () => signOut(auth());

/** Native Google sign-in needs a development build (not Expo Go) and a Web client ID. */
async function nativeGoogleCredential() {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) throw new Error('Google sign-in needs EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. See the README.');
  let google: typeof import('@react-native-google-signin/google-signin');
  try {
    google = require('@react-native-google-signin/google-signin');
  } catch {
    throw new Error('Google sign-in isn’t available in Expo Go. Make a development build (see README).');
  }
  google.GoogleSignin.configure({ webClientId, iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID });
  await google.GoogleSignin.hasPlayServices();
  const response = await google.GoogleSignin.signIn();
  if (response.type !== 'success' || !response.data.idToken) return null;
  return GoogleAuthProvider.credential(response.data.idToken);
}

export async function signInWithGoogle() {
  if (Platform.OS === 'web') {
    await signInWithPopup(auth(), new GoogleAuthProvider());
    return;
  }
  const credential = await nativeGoogleCredential();
  if (credential) await signInWithCredential(auth(), credential);
}

export const usesPassword = () => auth().currentUser?.providerData.some((p) => p.providerId === 'password') ?? false;

/** Firebase requires a recent sign-in before an account can be deleted. */
export async function reauthenticate(password: string) {
  const user = auth().currentUser;
  if (!user) throw new Error('You are signed out.');
  if (usesPassword()) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  } else if (Platform.OS === 'web') {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  } else {
    const credential = await nativeGoogleCredential();
    if (!credential) throw new Error('Google sign-in was cancelled.');
    await reauthenticateWithCredential(user, credential);
  }
}

export async function deleteCurrentUser() {
  const user = auth().currentUser;
  if (user) await deleteUser(user);
}
