import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, layout, radius, space, type } from '@/theme/tokens';
import { Button } from '.';
import { Frost } from './Frost';

export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={s.sheet} accessibilityViewIsModal>
          <Frost />
          <Text style={s.title}>{title}</Text>
          <ScrollView contentContainerStyle={{ gap: space.md }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

interface Choice { label: string; danger?: boolean; run: () => void }
interface Request { title: string; message?: string; choices: Choice[] }
const Ctx = createContext<(r: Request) => void>(() => {});
/** A themed replacement for Alert, which does nothing on web. */
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const open = useCallback((r: Request) => setRequest(r), []);
  const close = () => setRequest(null);
  return (
    <Ctx.Provider value={open}>
      {children}
      <Sheet visible={!!request} title={request?.title ?? ''} onClose={close}>
        {request?.message ? <Text style={s.message}>{request.message}</Text> : null}
        {request?.choices.map((c) => (
          <Button key={c.label} title={c.label} variant={c.danger ? 'danger' : 'glass'} onPress={() => { close(); c.run(); }} />
        ))}
        <Button title="Cancel" variant="text" onPress={close} />
      </Sheet>
    </Ctx.Provider>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: layout.maxWidth, maxHeight: '85%', overflow: 'hidden', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: 1, borderColor: colors.borderStrong, padding: space.xl, gap: space.md },
  title: { ...type.title, color: colors.text },
  message: { ...type.body, color: colors.textSoft },
});
