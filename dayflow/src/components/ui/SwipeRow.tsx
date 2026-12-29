import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { tick } from '@/services/haptics';
import { colors, radius, space, type } from '@/theme/tokens';
import { Icon, type IconName } from '.';

export type SwipeAction = { label: string; icon: IconName; color: string; run: () => void };

/** How far a row must travel before letting go does something. */
const TRIGGER = 80;
const LIMIT = 120;

/**
 * Swipe right for `right`, left for `left`. A shortcut only: every action must also be reachable by
 * tapping, for people who can't swipe.
 */
export function SwipeRow({ right, left, gap = 0, children }: { right?: SwipeAction; left?: SwipeAction; gap?: number; children: ReactNode }) {
  const x = useRef(new Animated.Value(0)).current;
  const armed = useRef(false);
  const dragged = useRef(false);
  const root = useRef<ComponentRef<typeof View>>(null);
  // Browsers send a click when a mouse drag ends; without this a swipe would also open the row.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = root.current as unknown as HTMLElement;
    const swallow = (e: Event) => {
      if (dragged.current) e.stopPropagation();
      dragged.current = false;
    };
    const start = () => {
      dragged.current = false;
    };
    node.addEventListener('click', swallow, true);
    node.addEventListener('pointerdown', start, true);
    return () => {
      node.removeEventListener('click', swallow, true);
      node.removeEventListener('pointerdown', start, true);
    };
  }, []);
  const actions = useRef({ right, left });
  actions.current = { right, left };

  const settle = () => {
    armed.current = false;
    Animated.spring(x, { toValue: 0, bounciness: 4, useNativeDriver: false }).start();
  };
  const horizontal = (dx: number, dy: number) =>
    Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 2 && !!(dx > 0 ? actions.current.right : actions.current.left);

  const pan = useRef(
    PanResponder.create({
      // Capture, so the drag wins over the buttons inside the row, but leave scrolling alone.
      onMoveShouldSetPanResponderCapture: (_, g) => horizontal(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragged.current = true;
      },
      onPanResponderMove: (_, g) => {
        const action = g.dx > 0 ? actions.current.right : actions.current.left;
        x.setValue(action ? Math.max(-LIMIT, Math.min(LIMIT, g.dx)) : 0);
        const past = !!action && Math.abs(g.dx) >= TRIGGER;
        if (past && !armed.current) tick();
        armed.current = past;
      },
      onPanResponderRelease: (_, g) => {
        const action = g.dx > 0 ? actions.current.right : actions.current.left;
        settle();
        if (action && Math.abs(g.dx) >= TRIGGER) action.run();
      },
      onPanResponderTerminate: settle,
    }),
  ).current;

  // Each panel is only as wide as the gap the row has opened, so nothing shows through the glass.
  const panel = (action: SwipeAction | undefined, side: 'left' | 'right') =>
    action && (
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[s.panel, { [side]: 0, top: gap, bottom: gap, backgroundColor: action.color, width: x.interpolate(side === 'left' ? { inputRange: [0, LIMIT], outputRange: [0, LIMIT - space.sm], extrapolate: 'clamp' } : { inputRange: [-LIMIT, 0], outputRange: [LIMIT - space.sm, 0], extrapolate: 'clamp' }) }]}
      >
        <Icon name={action.icon} size={20} color={colors.bg} />
        <Text style={s.label} numberOfLines={1}>{action.label}</Text>
      </Animated.View>
    );

  return (
    <View ref={root} style={Platform.OS === 'web' ? ({ userSelect: 'none' } as object) : undefined} {...pan.panHandlers}>
      {panel(right, 'left')}
      {panel(left, 'right')}
      <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { position: 'absolute', borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  label: { ...type.caption, fontWeight: '600', color: colors.bg },
});
