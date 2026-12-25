// @ts-ignore: test taklidi düz JS
import { fake } from '../jest/firebaseFake';
import { UserProfile } from '../src/services/auth';
import { Band, createBand } from '../src/services/bands';
import {
  createEvent,
  EventInput,
  normalizeTicketUrl,
  setGoing,
  subscribeUpcomingEvents,
} from '../src/services/events';
import { setFollowing } from '../src/services/follows';
import {
  addComment,
  createPost,
  setLiked,
  subscribePostsOfBands,
} from '../src/services/posts';
import { combineDateTime, formatEventDate, monthGrid } from '../src/utils/date';

const musician: UserProfile = {
  uid: 'm1',
  username: 'deniz',
  displayName: 'deniz',
  email: 'deniz@example.test',
  role: 'musician',
};
const HOUR = 60 * 60 * 1000;

const concert = (over: Partial<EventInput> = {}): EventInput => ({
  title: '',
  description: '',
  venue: 'Test Sahnesi',
  address: '',
  city: 'İzmir',
  startsAt: Date.now() + 24 * HOUR,
  price: '',
  ticketUrl: '',
  image: null,
  ...over,
});

const first = <T>(sub: (cb: (v: T) => void) => () => void) =>
  new Promise<T>(resolve => {
    const unsub = sub(v => {
      unsub();
      resolve(v);
    });
  });

let band: Band;
beforeEach(async () => {
  fake.reset();
  band = await createBand(musician, {
    name: 'Test Grubu',
    genre: 'Caz',
    city: 'İzmir',
    instrument: 'Bas',
    bio: '',
  });
});

test('konser grup bilgisiyle oluşur, adı boşsa grup adından türer', async () => {
  const id = await createEvent(musician, band, concert());
  expect(fake.read(`events/${id}`)).toMatchObject({
    bandId: band.id,
    title: 'Test Grubu Konseri',
    goingCount: 0,
    cancelled: false,
  });
});

test('geçmiş tarihli veya mekansız konser reddedilir', async () => {
  await expect(
    createEvent(musician, band, concert({ startsAt: Date.now() - 1 })),
  ).rejects.toThrow('gelecekte');
  await expect(
    createEvent(musician, band, concert({ venue: ' ' })),
  ).rejects.toThrow('Mekan');
});

test('yaklaşan konserler tarihe göre sıralanır, bitenler çıkar', async () => {
  await createEvent(
    musician,
    band,
    concert({ title: 'Geç', startsAt: Date.now() + 48 * HOUR }),
  );
  await createEvent(musician, band, concert({ title: 'Erken' }));
  fake.seed('events/eski', { title: 'Eski', startsAt: Date.now() - 5 * HOUR });
  const list = await first<any[]>(cb => subscribeUpcomingEvents(cb, () => {}));
  expect(list.map(e => e.title)).toEqual(['Erken', 'Geç']);
});

test('katılım, takip ve beğeni tekrarlansa da bir kez sayılır', async () => {
  const id = await createEvent(musician, band, concert());
  await setGoing(musician, id, true);
  await setGoing(musician, id, true);
  expect(fake.read(`events/${id}`).goingCount).toBe(1);
  await setGoing(musician, id, false);
  expect(fake.read(`events/${id}`).goingCount).toBe(0);

  await setFollowing('u2', band.id, true);
  await setFollowing('u2', band.id, true);
  expect(fake.read(`bands/${band.id}`).followerCount).toBe(1);

  fake.seed('posts/p1', { likeCount: 0, commentCount: 0 });
  await setLiked('u2', 'p1', true);
  await setLiked('u2', 'p1', true);
  await addComment(musician, 'p1', ' harika ');
  await addComment(musician, 'p1', '   ');
  expect(fake.read('posts/p1')).toEqual({ likeCount: 1, commentCount: 1 });
});

test('takip akışı 30 gruptan fazlasını da birleştirir', async () => {
  const other = { ...band, id: 'uzak' };
  await createPost(musician, band, { text: 'bir', image: null, event: null });
  await createPost(musician, other, { text: 'iki', image: null, event: null });
  const ids = [band.id, ...Array.from({ length: 35 }, (_, i) => `b${i}`), 'uzak'];
  const list = await first<any[]>(cb =>
    subscribePostsOfBands(ids, cb, () => {}),
  );
  expect(list.map(p => p.text).sort()).toEqual(['bir', 'iki']);
});

test('boş gönderi reddedilir', async () => {
  await expect(
    createPost(musician, band, { text: ' ', image: null, event: null }),
  ).rejects.toThrow('Bir şeyler yaz');
});

test('bilet bağlantısı yalnızca web adresi olabilir', () => {
  expect(normalizeTicketUrl('bilet.example.com/1')).toBe(
    'https://bilet.example.com/1',
  );
  expect(normalizeTicketUrl('')).toBe('');
  expect(() => normalizeTicketUrl('javascript:alert(1)')).toThrow();
});

test('tarih yardımcıları', () => {
  const at = combineDateTime(new Date(2027, 2, 13), '20:30')!;
  expect(formatEventDate(at, new Date(2027, 0, 1).getTime())).toBe(
    '13 Mart Cumartesi, 20:30',
  );
  expect(combineDateTime(new Date(), '25:00')).toBeNull();
  const grid = monthGrid(2027, 1); // 1 Şubat 2027 Pazartesi
  expect(grid[0]).toBe(1);
  expect(grid).toHaveLength(28);
});
