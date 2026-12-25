import { CITIES } from '../constants/cities';
import { foldTurkish } from './text';

export interface Coords {
  lat: number;
  lon: number;
}

const NAMES = Object.keys(CITIES);
const BY_KEY = new Map(NAMES.map(name => [foldTurkish(name), name]));

export function cityCoords(city: string): Coords | null {
  const name = BY_KEY.get(foldTurkish(city.trim()));
  return name ? { lat: CITIES[name][0], lon: CITIES[name][1] } : null;
}

/** Yazılanla başlayan iller; zaten tam bir il yazıldıysa boş. */
export function suggestCities(text: string): string[] {
  const q = foldTurkish(text.trim());
  if (!q || NAMES.includes(text.trim())) {
    return [];
  }
  return NAMES.filter(name => foldTurkish(name).startsWith(q)).slice(0, 5);
}

export function distanceKm(a: Coords, b: Coords): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function nearestCity(here: Coords): { name: string; km: number } {
  return NAMES.map(name => ({
    name,
    km: distanceKm(here, { lat: CITIES[name][0], lon: CITIES[name][1] }),
  })).reduce((best, c) => (c.km < best.km ? c : best));
}

export interface Placed<T> {
  item: T;
  km: number | null;
}

const NEAR_KM = 100;

/**
 * Konserleri "yakında" ve "diğer şehirler" diye ayırır. Mesafe il merkezine
 * göredir. Yakındakiler tarih sırasını korur, diğerleri uzaklığa göre dizilir.
 */
export function groupByDistance<T extends { city: string }>(
  items: T[],
  here: Coords,
): { near: Placed<T>[]; far: Placed<T>[] } {
  const placed = items.map(item => {
    const at = cityCoords(item.city);
    return { item, km: at ? Math.round(distanceKm(here, at)) : null };
  });
  return {
    near: placed.filter(p => p.km !== null && p.km <= NEAR_KM),
    far: placed
      .filter(p => p.km === null || p.km > NEAR_KM)
      .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || 0),
  };
}
