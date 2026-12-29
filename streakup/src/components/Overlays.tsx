import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closeDialog, useUi } from '@/store/ui';
import { color, space, TAB_BAR_SPACE } from '@/theme';
import { Button } from './Button';
import { Glass } from './Glass';
import { Text } from './Text';

export function DialogHost() {
  const dialog = useUi((s) => s.dialog);
  if (!dialog) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={closeDialog}>
      <View style={styles.scrim}>
        <Glass blur strong style={styles.dialog}>
          <Text variant="heading">{dialog.title}</Text>
          {dialog.message ? <Text>{dialog.message}</Text> : null}
          <View style={styles.actions}>
            {dialog.onConfirm ? <Button variant="secondary" label={dialog.cancel ?? 'Cancel'} onPress={closeDialog} style={{ flex: 1 }} /> : null}
            <Button
              variant={dialog.destructive ? 'danger' : 'primary'}
              label={dialog.confirm ?? 'OK'}
              style={{ flex: 1 }}
              onPress={() => {
                closeDialog();
                dialog.onConfirm?.();
              }}
            />
          </View>
        </Glass>
      </View>
    </Modal>
  );
}

export function ToastHost() {
  const toast = useUi((s) => s.toast);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => useUi.setState({ toast: null }), 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <Animated.View key={toast.id} entering={FadeInDown.duration(220)} exiting={FadeOutDown} pointerEvents="none" style={[styles.toast, { bottom: insets.bottom + TAB_BAR_SPACE - 8 }]}>
      <Animated.View entering={FadeIn} style={styles.toastBody} accessibilityLiveRegion="polite" accessibilityRole="alert">
        <Text variant="label">{toast.text}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(4,5,8,0.72)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: { width: '100%', maxWidth: 400, gap: space.md, padding: space.xl, backgroundColor: 'rgba(30,31,44,0.82)' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  toast: { position: 'absolute', left: space.xl, right: space.xl, alignItems: 'center' },
  toastBody: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: '#252738', borderWidth: 1, borderColor: color.lineStrong, maxWidth: 420 },
});
