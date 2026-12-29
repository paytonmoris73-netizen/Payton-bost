import { Switch, View } from 'react-native';
import { Button, Header, IconButton, Row, Screen, Section, Toggle } from '@/components/ui';
import { DEFAULT_PREFS, WIDGETS } from '@/logic/prefs';
import { weatherEnabled } from '@/services/weather';
import { usePrefs, useAccent } from '@/state/session';

export default function Customize() {
  const { prefs, savePrefs } = usePrefs();
  const accent = useAccent();
  const widgets = prefs.widgets.filter((w) => w.id !== 'weather' || weatherEnabled);
  const hidden = prefs.widgets.filter((w) => !widgets.includes(w));
  const swap = (i: number, j: number) => {
    const next = [...widgets];
    [next[i], next[j]] = [next[j], next[i]];
    savePrefs({ widgets: [...next, ...hidden] });
  };

  return (
    <Screen>
      <Header title="Customize Home" back />
      <Toggle label="Compact layout" hint="Tighter spacing, shorter sections" value={prefs.compact} onChange={(compact) => savePrefs({ compact })} />
      <Toggle label="Vibration" hint="A small buzz when you tick something off or swipe" value={prefs.haptics} onChange={(haptics) => savePrefs({ haptics })} />
      <Section title="Sections, top to bottom" />
      {widgets.map((w, i) => (
        <Row
          key={w.id}
          title={WIDGETS[w.id]}
          right={
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {i > 0 && <IconButton icon="arrow-up" label={`Move ${WIDGETS[w.id]} up`} onPress={() => swap(i, i - 1)} />}
              {i < widgets.length - 1 && <IconButton icon="arrow-down" label={`Move ${WIDGETS[w.id]} down`} onPress={() => swap(i, i + 1)} />}
              <Switch accessibilityLabel={`Show ${WIDGETS[w.id]}`} value={w.visible} trackColor={{ true: accent.solid }} onValueChange={(visible) => savePrefs({ widgets: prefs.widgets.map((x) => (x.id === w.id ? { ...x, visible } : x)) })} />
            </View>
          }
        />
      ))}
      <Button title="Reset to default" variant="text" onPress={() => savePrefs({ widgets: DEFAULT_PREFS.widgets, compact: false })} />
    </Screen>
  );
}
