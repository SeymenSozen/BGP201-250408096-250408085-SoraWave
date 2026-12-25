import { CITIES } from '../src/constants/cities';
import {
  cityCoords,
  distanceKm,
  groupByDistance,
  nearestCity,
  suggestCities,
} from '../src/utils/geo';

const at = (city: string) => cityCoords(city)!;

test('81 il var ve hepsi Türkiye sınırları içinde', () => {
  expect(Object.keys(CITIES)).toHaveLength(81);
  Object.values(CITIES).forEach(([lat, lon]) => {
    expect(lat > 35.8 && lat < 42.2 && lon > 25.6 && lon < 44.9).toBe(true);
  });
});

test('il adı Türkçe harf ve büyük/küçük harf farkıyla bulunur', () => {
  expect(cityCoords('istanbul')).toEqual(at('İstanbul'));
  expect(cityCoords(' IZMIR ')).toEqual(at('İzmir'));
  expect(cityCoords('Berlin')).toBeNull();
});

test('uzaklık gerçeğe yakındır', () => {
  // İstanbul - Ankara kuş uçuşu yaklaşık 350 km
  const km = distanceKm(at('İstanbul'), at('Ankara'));
  expect(km).toBeGreaterThan(330);
  expect(km).toBeLessThan(370);
  expect(nearestCity({ lat: 40.99, lon: 29.03 }).name).toBe('İstanbul');
});

test('yakındakiler ayrılır, diğerleri uzaklığa göre, bilinmeyen en sonda', () => {
  const list = ['Berlin', 'Van', 'Ankara', 'Yalova', 'İstanbul'].map(city => ({
    city,
  }));
  const { near, far } = groupByDistance(list, at('İstanbul'));
  expect(near.map(p => p.item.city)).toEqual(['Yalova', 'İstanbul']);
  expect(far.map(p => p.item.city)).toEqual(['Ankara', 'Van', 'Berlin']);
  expect(far[2].km).toBeNull();
});

test('il önerisi yazdıkça gelir, tam yazılınca kaybolur', () => {
  expect(suggestCities('ist')).toEqual(['İstanbul']);
  expect(suggestCities('İstanbul')).toEqual([]);
  expect(suggestCities('')).toEqual([]);
});
