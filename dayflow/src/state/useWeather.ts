import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { errorMessage } from '@/logic/validation';
import type { Weather } from '@/logic/weather';
import { cachedWeather, currentPlace, fetchWeather } from '@/services/weather';
import { usePrefs, useSession } from './session';

const FRESH_MS = 30 * 60_000;

/** Cached forecast first, then refreshed if older than 30 minutes. Never invents values. */
export function useWeather() {
  const uid = useSession().user!.uid;
  const { prefs } = usePrefs();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { latitude, longitude, name, auto } = prefs.place ?? {};
  const unit = prefs.unit;

  const load = useCallback(
    async (force: boolean) => {
      if (latitude === undefined || longitude === undefined) return setWeather(null);
      const cached = await cachedWeather(uid);
      const usable = cached && cached.unit === unit && cached.place === name ? cached : null;
      setWeather(usable);
      if (!force && usable && Date.now() - usable.fetchedAt < FRESH_MS) return;
      setLoading(true);
      setError(null);
      try {
        // Follow the device if the user chose that, without prompting again.
        const moved = auto ? await currentPlace(false).catch(() => null) : null;
        setWeather(await fetchWeather(uid, moved ? { ...moved, name: name! } : { latitude, longitude, name: name!, auto: !!auto }, unit));
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [uid, latitude, longitude, name, auto, unit],
  );

  useEffect(() => {
    void load(false);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void load(false));
    return () => sub.remove();
  }, [load]);

  const refresh = useCallback(() => void load(true), [load]);
  return { weather, loading, error, refresh };
}
