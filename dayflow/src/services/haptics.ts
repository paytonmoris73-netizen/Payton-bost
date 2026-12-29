import * as Haptics from 'expo-haptics';

let on = true;
export const setHaptics = (enabled: boolean) => {
  on = enabled;
};

// Vibration is a nicety: devices without it, and browsers that refuse, are ignored.
const play = (effect: () => Promise<void>) => {
  if (on) effect().catch(() => {});
};

/** A light tick: ticking off a step or item, or a swipe reaching the point where it will act. */
export const tick = () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
/** Something was finished. */
export const success = () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
