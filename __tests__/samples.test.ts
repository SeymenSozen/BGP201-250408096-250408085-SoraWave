// @ts-ignore: test taklidi düz JS
import { fake } from '../jest/firebaseFake';
import { UserProfile } from '../src/services/auth';
import { Band } from '../src/services/bands';
import { formatPrice } from '../src/utils/text';
import { addSample, deleteSample, formatLength } from '../src/services/samples';

const me = { uid: 'm1', username: 'deniz' } as UserProfile;
const band = { id: 'b1', name: 'Test Grubu' } as Band;
const sample = { audio: 'AAAA', durationMs: 30000 };

beforeEach(() => fake.reset());

test('ses listeden ayrı belgede saklanır, silinince ikisi de gider', async () => {
  await addSample(me, band, ' Deneme ', sample);
  expect(fake.read('samples/b1_1')).toMatchObject({
    title: 'Deneme',
    durationMs: 30000,
  });
  expect(fake.read('samples/b1_1')).not.toHaveProperty('audio');
  expect(fake.read('sampleAudio/b1_1').audio).toBe('AAAA');
  await deleteSample('b1_1');
  expect(fake.read('samples/b1_1')).toBeUndefined();
  expect(fake.read('sampleAudio/b1_1')).toBeUndefined();
});

test('grup başına üç örnek sınırı, boşalan yuva yeniden kullanılır', async () => {
  await addSample(me, band, 'bir', sample);
  await addSample(me, band, 'iki', sample);
  await addSample(me, band, 'üç', sample);
  await expect(addSample(me, band, 'dört', sample)).rejects.toThrow(
    'En fazla 3',
  );
  await deleteSample('b1_2');
  await addSample(me, band, 'dört', sample);
  expect(fake.read('samples/b1_2').title).toBe('dört');
});

test('adsız veya çok büyük örnek reddedilir', async () => {
  await expect(addSample(me, band, ' ', sample)).rejects.toThrow('adını yaz');
  await expect(
    addSample(me, band, 'büyük', { audio: 'A'.repeat(900001), durationMs: 1 }),
  ).rejects.toThrow('çok büyük');
});

test('şarkı süresi dakika:saniye yazılır', () => {
  expect(formatLength(30000)).toBe('0:30');
  expect(formatLength(64600)).toBe('1:05');
});

test('ücret yalnızca rakamsa TL eklenir', () => {
  expect(formatPrice('5000')).toBe('5.000 TL');
  expect(formatPrice('250 TL')).toBe('250 TL');
  expect(formatPrice('0')).toBe('Ücretsiz');
  expect(formatPrice('')).toBe('Ücret belirtilmedi');
  expect(formatPrice('Ücretsiz')).toBe('Ücretsiz');
});
