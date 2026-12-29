import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Chip, Empty, Field, Header, Icon, IconButton, Loading, Row, Screen, Section, Wrap, text, type IconName } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { formatLong, formatTime, toKey } from '@/logic/dates';
import { ago, condition } from '@/logic/weather';
import { errorMessage } from '@/logic/validation';
import { currentPlace, searchPlaces, weatherEnabled } from '@/services/weather';
import { usePrefs } from '@/state/session';
import { useWeather } from '@/state/useWeather';
import { colors, space, type } from '@/theme/tokens';
import type { WeatherPlace } from '@/types';

export default function WeatherScreen() {
  if (!weatherEnabled) {
    return (
      <Screen>
        <Header title="Weather" back />
        <Empty icon="cloud-offline-outline" title="Live weather isn’t switched on" hint="It’s an optional integration. DAYFLOW shows no weather rather than made-up numbers." />
      </Screen>
    );
  }
  return <Live />;
}

function Live() {
  const { prefs, savePrefs } = usePrefs();
  const { weather, loading, error, refresh } = useWeather();
  const toast = useToast();
  const [city, setCity] = useState('');
  const [places, setPlaces] = useState<WeatherPlace[] | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const find = () => city.trim() && run(async () => setPlaces(await searchPlaces(city.trim())));
  const choose = (place: WeatherPlace) => { savePrefs({ place }); setPlaces(null); setCity(''); };
  const deg = prefs.unit === 'celsius' ? '°C' : '°F';

  return (
    <Screen>
      <Header title="Weather" back right={prefs.place ? <IconButton icon="refresh" label="Refresh weather" onPress={refresh} /> : undefined} />
      {loading && !weather && <Loading />}
      {error && <Text style={[text.label, { color: colors.warning }]}>{error}{weather ? ' Showing the last forecast.' : ''}</Text>}
      {!prefs.place && <Empty icon="location-outline" title="Choose a location" hint="Use your position or search for a city." />}
      {weather && (
        <>
          <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
            <Text style={text.heading}>{weather.place}</Text>
            <Icon name={condition(weather.current.code, weather.current.isDay).icon as IconName} size={56} color={colors.textSoft} />
            <Text style={{ fontSize: 56, fontWeight: '200', color: colors.text }}>{Math.round(weather.current.temp)}{deg}</Text>
            <Text style={text.label}>{condition(weather.current.code).label} · Feels like {Math.round(weather.current.feels)}°{weather.current.precipitation != null ? ` · ${weather.current.precipitation}% precipitation` : ''}</Text>
            <Text style={text.caption}>Updated {ago(weather.fetchedAt, Date.now())} · Data: Open-Meteo.com</Text>
          </View>
          <Section title="Hourly" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.lg }}>
            {weather.hours.map((h) => (
              <View key={h.time} style={{ alignItems: 'center', gap: 4 }}>
                <Text style={text.caption}>{formatTime(h.time.slice(11)).replace(':00', '')}</Text>
                <Icon name={condition(h.code, h.isDay).icon as IconName} />
                <Text style={[type.label, { color: colors.text }]}>{Math.round(h.temp)}°</Text>
                <Text style={text.caption}>{h.rain ?? '–'}%</Text>
              </View>
            ))}
          </ScrollView>
          <Section title="7 days" />
          {weather.days.map((d) => (
            <Row
              key={d.date}
              icon={condition(d.code).icon as IconName}
              title={d.date === toKey(new Date()) ? 'Today' : formatLong(d.date)}
              subtitle={`${condition(d.code).label}${d.rain != null ? ` · ${d.rain}% precipitation` : ''}`}
              right={<Text style={text.label}>{Math.round(d.max)}° / {Math.round(d.min)}°</Text>}
            />
          ))}
        </>
      )}

      <Section title="Location" />
      <Button title="Use my location" icon="navigate-outline" variant="glass" busy={busy} onPress={() => run(async () => { const p = await currentPlace(true); if (p) choose(p); })} />
      <Field label="Search for a city" icon="search-outline" value={city} onChangeText={setCity} onSubmitEditing={find} right={<IconButton icon="arrow-forward" label="Find city" onPress={find} />} />
      {places?.length === 0 && <Text style={text.caption}>No places found.</Text>}
      {places?.map((p) => <Row key={`${p.latitude},${p.longitude}`} title={p.name} onPress={() => choose(p)} />)}
      <Wrap>
        <Chip label="Celsius" active={prefs.unit === 'celsius'} onPress={() => savePrefs({ unit: 'celsius' })} />
        <Chip label="Fahrenheit" active={prefs.unit === 'fahrenheit'} onPress={() => savePrefs({ unit: 'fahrenheit' })} />
      </Wrap>
    </Screen>
  );
}
