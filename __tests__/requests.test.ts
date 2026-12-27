// @ts-ignore: test taklidi düz JS
import { fake } from '../jest/firebaseFake';
import { withEmoji } from '../src/constants/music';
import { UserProfile } from '../src/services/auth';
import {
  Band,
  createBand,
  inviteMusicianToBand,
  respondToBandRequest,
  sendJoinRequest,
} from '../src/services/bands';

const user = (uid: string, username: string): UserProfile => ({
  uid,
  username,
  displayName: username,
  email: `${username}@example.test`,
  role: 'musician',
});
const owner = user('m1', 'deniz');
const other = user('m2', 'ekin');

let band: Band;
beforeEach(async () => {
  fake.reset();
  fake.seed('users/m2', other);
  fake.seed('usernames/ekin', { uid: 'm2' });
  band = await createBand(owner, {
    name: 'Test Grubu',
    genre: 'Caz',
    city: 'İzmir',
    instrument: 'Bas',
    bio: '',
  });
});
const members = () => fake.read(`bands/${band.id}`).memberIds;

test('grup davet kodu olmadan kurulur', () => {
  expect(fake.read(`bands/${band.id}`)).not.toHaveProperty('inviteCode');
});

test('katılma isteği uid ile tekildir, onaylanınca üye eklenir', async () => {
  await sendJoinRequest(other, band, 'Davul', 'Selam');
  const id = `${band.id}_m2_join_request`;
  expect(fake.read(`bandRequests/${id}`)).toMatchObject({
    fromUid: 'm2',
    toUid: 'm1',
    status: 'pending',
  });
  await expect(sendJoinRequest(other, band, 'Davul', '')).rejects.toThrow(
    'zaten bekleyen',
  );
  expect(members()).toEqual(['m1']);
  await respondToBandRequest(id, true);
  expect(members()).toEqual(['m1', 'm2']);
});

test('reddedilen müzisyen üye olmaz ama yeniden istek gönderebilir', async () => {
  const id = `${band.id}_m2_join_request`;
  await sendJoinRequest(other, band, 'Davul', '');
  await respondToBandRequest(id, false);
  expect(members()).toEqual(['m1']);
  await sendJoinRequest(other, band, 'Gitar', '');
  expect(fake.read(`bandRequests/${id}`)).toMatchObject({
    status: 'pending',
    instrument: 'Gitar',
  });
});

test('davet kabul edilince üye eklenir, ikinci davet engellenir', async () => {
  await inviteMusicianToBand(owner, band, 'ekin', 'Vokal');
  await expect(
    inviteMusicianToBand(owner, band, 'ekin', 'Vokal'),
  ).rejects.toThrow('zaten bekleyen');
  await respondToBandRequest(`${band.id}_m2_invite`, true);
  expect(members()).toEqual(['m1', 'm2']);
});

test('emoji yalnızca bilinen adlara eklenir', () => {
  expect(withEmoji('Davul')).toBe('🥁 Davul');
  expect(withEmoji('Saksafon')).toBe('Saksafon');
});
