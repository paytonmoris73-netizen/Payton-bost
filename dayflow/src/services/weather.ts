import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { forecastUrl, parseForecast, type Weather } from '@/logic/weather';
import type { WeatherPlace } from '@/types';

const BASE = process.env.EXPO_PUBLIC_WEATHER_API_URL || 'https://api.open-meteo.com';
const GEO = process.env.EXPO_PUBLIC_GEOCODING_API_URL || 'https://geocoding-api.open-meteo.com';
const KEY = process.env.EXPO_PUBLIC_WEATHER_API_KEY;

/** Off unless switched on: the core app needs no outside data service. */
export const weatherEnabled = process.env.EXPO_PUBLIC_WEATHER_ENABLED === '1';

const cacheKey = (uid: string) => `dayflow:weather:${uid}`;

async function getJson(url: string) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10_000);
  try {
    const res = await fetch(url, { signal: abort.signal });
    if (!res.ok) throw new Error(`The weather service is unavailable (${res.status}).`);
    return await res.json();
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('The weather')) throw e;
    throw new Error('Couldn’t reach the weather service. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeather(uid: string, place: WeatherPlace, unit: Weather['unit']) {
  const weather = parseForecast(await getJson(forecastUrl(BASE, KEY, place, unit)), place.name, unit, Date.now());
  await AsyncStorage.setItem(cacheKey(uid), JSON.stringify(weather));
  return weather;
}

export async function cachedWeather(uid: string): Promise<Weather | null> {
  const raw = await AsyncStorage.getItem(cacheKey(uid));
  return raw ? JSON.parse(raw) : null;
}

export async function searchPlaces(name: string): Promise<WeatherPlace[]> {
  const url = `${GEO}/v1/search?${new URLSearchParams({ name, count: '6', ...(KEY ? { apikey: KEY } : {}) })}`;
  const json = await getJson(url);
  return (json.results ?? []).map((r: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
    auto: false,
  }));
}

/** Asks for permission only when the user chooses "use my location". */
export async function currentPlace(ask: boolean): Promise<WeatherPlace | null> {
  const permission = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
  if (!permission.granted) {
    if (ask) throw new Error('Location permission is off. Search for a city instead.');
    return null;
  }
  // City-level accuracy is all a forecast needs.
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  let name = 'Current location';
  if (Platform.OS !== 'web') {
    const [address] = await Location.reverseGeocodeAsync(coords).catch(() => []);
    name = address?.city ?? address?.region ?? name;
  }
  return { name, latitude: coords.latitude, longitude: coords.longitude, auto: true };
}
