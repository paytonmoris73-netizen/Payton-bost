import { BlurTargetView, BlurView } from 'expo-blur';
import { createContext, useContext, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';

export type Target = RefObject<ComponentRef<typeof View> | null>;

/*
 * iOS and web blur whatever is behind a view. Android has to be told which layer to blur, and that
 * layer must not contain the blur itself. So content sits in a BlurTarget, and only the things drawn
 * beside it (tab bar, toast, confirmation sheet) can see it. Elsewhere Android gets a solid panel.
 */
const Ctx = createContext<Target | null>(null);

export function BlurRoot({ target, children }: { target: Target; children: ReactNode }) {
  return <Ctx.Provider value={target}>{children}</Ctx.Provider>;
}

export function BlurTarget({ target, children }: { target?: Target; children: ReactNode }) {
  const outer = useContext(Ctx);
  return (
    <BlurTargetView ref={target ?? outer ?? undefined} style={{ flex: 1 }}>
      <Ctx.Provider value={null}>{children}</Ctx.Provider>
    </BlurTargetView>
  );
}

export const useBlurTarget = () => useRef<ComponentRef<typeof View>>(null);

/** Frosted background for a panel. Put it first inside a view with `overflow: 'hidden'`. */
export function Frost({ target, intensity = 40 }: { target?: Target; intensity?: number }) {
  const outer = useContext(Ctx);
  const source = target ?? outer;
  const solid = Platform.OS === 'android' && !source;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {!solid && <BlurView style={StyleSheet.absoluteFill} tint="dark" intensity={intensity} blurTarget={source ?? undefined} blurMethod={source ? 'dimezisBlurViewSdk31Plus' : 'none'} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: solid ? colors.glassSolid : colors.frost }]} />
    </View>
  );
}
