/** Parsing for Open-Meteo responses. Only values the service returned are ever shown. */
import type { WeatherPlace } from '../types';

export interface Weather {
  fetchedAt: number;
  place: string;
  unit: 'celsius' | 'fahrenheit';
  current: { time: string; temp: number; feels: number; code: number; isDay: boolean; precipitation: number | null };
  hours: { time: string; temp: number; code: number; rain: number | null; isDay: boolean }[];
  days: { date: string; max: number; min: number; code: number; rain: number | null }[];
}

export function forecastUrl(base: string, key: string | undefined, place: WeatherPlace, unit: Weather['unit']) {
  const params = new URLSearchParams({
    latitude: place.latitude.toFixed(3),
    longitude: place.longitude.toFixed(3),
    current: 'temperature_2m,apparent_temperature,weather_code,is_day,precipitation_probability',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: unit,
    timezone: 'auto',
    forecast_days: '7',
  });
  if (key) params.set('apikey', key);
  return `${base}/v1/forecast?${params}`;
}

const num = (v: unknown) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('The weather service sent an unexpected response.');
  return v;
};
const maybe = (v: unknown) => (typeof v === 'number' ? v : null);

export function parseForecast(json: any, place: string, unit: Weather['unit'], fetchedAt: number): Weather { // eslint-disable-line @typescript-eslint/no-explicit-any
  const c = json?.current, h = json?.hourly, d = json?.daily;
  if (!c || !h?.time || !d?.time) throw new Error('The weather service sent an unexpected response.');
  // Times come back as the place's local "YYYY-MM-DDTHH:mm", so compare as text.
  const from = h.time.findIndex((t: string) => t.slice(0, 13) >= String(c.time).slice(0, 13));
  return {
    fetchedAt,
    place,
    unit,
    current: { time: c.time, temp: num(c.temperature_2m), feels: num(c.apparent_temperature), code: num(c.weather_code), isDay: c.is_day === 1, precipitation: maybe(c.precipitation_probability) },
    hours: (h.time as string[]).slice(Math.max(0, from), Math.max(0, from) + 24).map((time, i) => {
      const j = Math.max(0, from) + i;
      return { time, temp: num(h.temperature_2m[j]), code: num(h.weather_code[j]), rain: maybe(h.precipitation_probability?.[j]), isDay: h.is_day?.[j] !== 0 };
    }),
    days: (d.time as string[]).map((date, i) => ({ date, max: num(d.temperature_2m_max[i]), min: num(d.temperature_2m_min[i]), code: num(d.weather_code[i]), rain: maybe(d.precipitation_probability_max?.[i]) })),
  };
}

/** WMO weather codes. */
export function condition(code: number, isDay = true): { label: string; icon: string } {
  if (code === 0) return { label: 'Clear', icon: isDay ? 'sunny' : 'moon' };
  if (code <= 2) return { label: 'Partly cloudy', icon: isDay ? 'partly-sunny' : 'cloudy-night' };
  if (code === 3) return { label: 'Overcast', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'cloudy' };
  if (code >= 95) return { label: 'Thunderstorm', icon: 'thunderstorm' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Snow', icon: 'snow' };
  if (code >= 51) return { label: code < 60 ? 'Drizzle' : 'Rain', icon: 'rainy' };
  return { label: 'Unknown', icon: 'cloud' };
}

export function ago(fetchedAt: number, now: number) {
  const min = Math.max(0, Math.round((now - fetchedAt) / 60_000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}
