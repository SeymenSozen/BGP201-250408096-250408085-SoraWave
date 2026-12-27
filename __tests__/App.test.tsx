/**
 * @format
 */

import React from 'react';
import { Text, TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
// @ts-ignore: test taklidi düz JS
import { fake } from '../jest/firebaseFake';

let tree: ReactTestRenderer.ReactTestRenderer;

const flatten = (c: any): string =>
  Array.isArray(c)
    ? c.map(flatten).join('')
    : typeof c === 'string' || typeof c === 'number'
    ? String(c)
    : '';

const texts = () =>
  tree.root.findAllByType(Text).map(t => flatten(t.props.children));

async function open(role: 'listener' | 'musician') {
  fake.reset();
  fake.seed('users/u1', {
    uid: 'u1',
    username: 'deniz',
    displayName: 'deniz',
    email: 'deniz@example.test',
    role,
  });
  fake.signInAs('u1', 'deniz@example.test');
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await ReactTestRenderer.act(async () => {});
}

afterEach(async () => {
  await ReactTestRenderer.act(async () => tree.unmount());
});

test('oturum yoksa giriş ekranı açılır', async () => {
  fake.reset();
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  expect(texts()).toContain('SoraWave');
  expect(texts()).not.toContain('Akış');
});

test('dinleyici akış ve konserleri görür, paylaşım yapamaz', async () => {
  await open('listener');
  expect(texts()).toEqual(
    expect.arrayContaining(['Akış', 'Konserler', 'Keşfet', 'Profil']),
  );
  expect(texts()).not.toContain('Gruplarım');
  expect(texts()).not.toContain('Paylaş');
});

test('müzisyen grup sekmesini ve paylaş düğmesini görür', async () => {
  await open('musician');
  expect(texts()).toEqual(expect.arrayContaining(['Gruplarım', 'Paylaş']));
});

async function press(label: string) {
  let node: any = tree.root
    .findAllByType(Text)
    .find(t => flatten(t.props.children) === label);
  while (node && !node.props.onPress) {
    node = node.parent;
  }
  await ReactTestRenderer.act(async () => node.props.onPress());
}

function seedConcert(memberId: string) {
  fake.seed('bands/b1', {
    name: 'Grup',
    genre: 'Caz',
    ownerId: memberId,
    memberIds: [memberId],
    members: [],
  });
  fake.seed('events/e1', {
    bandId: 'b1',
    bandName: 'Grup',
    genre: 'Caz',
    title: 'Deneme Konseri',
    description: '',
    venue: 'Sahne',
    address: '',
    city: 'Ankara',
    startsAt: Date.now() + 86400000,
    price: '5000',
    ticketUrl: '',
    image: null,
    cancelled: false,
    goingCount: 0,
  });
}

test('grup üyesi konserinde katıl yerine paylaş ve yönetim görür', async () => {
  await open('musician');
  await ReactTestRenderer.act(async () => {
    seedConcert('u1');
  });
  await ReactTestRenderer.act(async () => tree.unmount());
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await press('Konserler');
  await press('Deneme Konseri');
  expect(texts()).toEqual(
    expect.arrayContaining([
      'Konseri paylaş',
      'Bu konser için gönderi paylaş',
      'Konseri iptal et',
      '5.000 TL',
    ]),
  );
  expect(texts()).not.toContain('Katıl 🎟️');
});

test('dinleyici konserde katıl düğmesini görür, yönetim görmez', async () => {
  await open('listener');
  await ReactTestRenderer.act(async () => {
    seedConcert('baska');
  });
  await ReactTestRenderer.act(async () => tree.unmount());
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await press('Konserler');
  await press('Deneme Konseri');
  expect(texts()).toContain('Katıl 🎟️');
  expect(texts()).not.toContain('Konseri paylaş');
  expect(texts()).not.toContain('Konseri iptal et');
});

test('konser eklenince sade özet açılır, gönderi ve katılım görünmez', async () => {
  await open('musician');
  await ReactTestRenderer.act(async () => {
    seedConcert('u1');
  });
  await ReactTestRenderer.act(async () => tree.unmount());
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await press('Konserler');
  await press('Konser ekle');
  await press('›');
  await press('15');
  const fill = async (placeholder: string, value: string) =>
    ReactTestRenderer.act(async () =>
      tree.root
        .findAllByType(TextInput)
        .find(i => i.props.placeholder === placeholder)!
        .props.onChangeText(value),
    );
  await fill('Sahnenin veya mekanın adı', 'Yeni Sahne');
  await fill('Örn. İstanbul', 'Ankara');
  await press('Konseri duyur');
  expect(texts()).toEqual(
    expect.arrayContaining([
      'Konserin yayında 🎉',
      'Konseri paylaş',
      'Tamam',
      'Yeni Sahne, Ankara',
    ]),
  );
  ['Katıl 🎟️', 'Bu konser için gönderi paylaş', 'Konseri iptal et'].forEach(
    label => expect(texts()).not.toContain(label),
  );
  await press('Tamam');
  expect(texts()).not.toContain('Konserin yayında 🎉');
});
