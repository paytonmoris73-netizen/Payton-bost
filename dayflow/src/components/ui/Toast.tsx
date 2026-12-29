import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '@/theme/tokens';
import { Frost } from './Frost';

const Ctx = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const show = useCallback((m: string) => setMessage(m), []);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);
  return (
    <Ctx.Provider value={show}>
      {children}
      {message && (
        <View style={s.wrap} pointerEvents="none" accessibilityLiveRegion="polite">
          <View style={s.pill}>
            <Frost />
            <Text style={s.text}>{message}</Text>
          </View>
        </View>
      )}
    </Ctx.Provider>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg, bottom: 104, alignItems: 'center' },
  pill: { borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.md, maxWidth: 480, overflow: 'hidden' },
  text: { ...type.label, color: colors.text, paddingVertical: space.md, paddingHorizontal: space.lg },
});
