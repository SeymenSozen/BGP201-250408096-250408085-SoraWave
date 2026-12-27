import firestore from '@react-native-firebase/firestore';
import { UserProfile } from './auth';
import { Band, getUsername } from './bands';

export interface ConcertEvent {
  id: string;
  bandId: string;
  bandName: string;
  genre: string;
  title: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  startsAt: number;
  price: string;
  ticketUrl: string;
  image: string | null;
  cancelled: boolean;
  goingCount: number;
  createdBy: string;
  createdAt?: any;
}

export interface Attendee {
  uid: string;
  username: string;
}

export interface EventInput {
  title: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  startsAt: number;
  price: string;
  ticketUrl: string;
  image: string | null;
}

// Başlamış konser bir süre daha listede kalır.
const STILL_ON_MS = 4 * 60 * 60 * 1000;

const events = () => firestore().collection('events');
const attendees = () => firestore().collection('eventAttendees');

function toEvent(doc: any): ConcertEvent {
  return { id: doc.id, ...doc.data() };
}

export function isPast(event: ConcertEvent): boolean {
  return event.startsAt + STILL_ON_MS < Date.now();
}

export function normalizeTicketUrl(raw: string): string {
  const url = raw.trim();
  if (!url) {
    return '';
  }
  const full = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  if (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(full)) {
    throw new Error('Bilet bağlantısı geçerli bir web adresi olmalı.');
  }
  return full;
}

export async function createEvent(
  profile: UserProfile,
  band: Band,
  input: EventInput,
): Promise<string> {
  const venue = input.venue.trim();
  const city = input.city.trim();
  if (!venue || !city) {
    throw new Error('Mekan ve şehir boş bırakılamaz.');
  }
  if (input.startsAt <= Date.now()) {
    throw new Error('Konser tarihi gelecekte olmalı.');
  }
  const ref = await events().add({
    bandId: band.id,
    bandName: band.name,
    genre: band.genre,
    title: input.title.trim() || `${band.name} Konseri`,
    description: input.description.trim(),
    venue,
    address: input.address.trim(),
    city,
    startsAt: input.startsAt,
    price: input.price.trim(),
    ticketUrl: normalizeTicketUrl(input.ticketUrl),
    image: input.image,
    cancelled: false,
    goingCount: 0,
    createdBy: profile.uid,
    createdAt: firestore.FieldValue.serverTimestamp(),
  });
  return ref.id;
}

export function subscribeUpcomingEvents(
  onUpdate: (list: ConcertEvent[]) => void,
  onError: (e: Error) => void,
) {
  return events()
    .where('startsAt', '>=', Date.now() - STILL_ON_MS)
    .orderBy('startsAt', 'asc')
    .limit(100)
    .onSnapshot(snap => onUpdate(snap.docs.map(toEvent)), onError);
}

export function subscribeBandEvents(
  bandId: string,
  onUpdate: (list: ConcertEvent[]) => void,
  onError: (e: Error) => void,
) {
  return events()
    .where('bandId', '==', bandId)
    .onSnapshot(
      snap =>
        onUpdate(snap.docs.map(toEvent).sort((a, b) => a.startsAt - b.startsAt)),
      onError,
    );
}

export function subscribeEvent(
  eventId: string,
  onUpdate: (event: ConcertEvent | null) => void,
  onError: (e: Error) => void,
) {
  return events()
    .doc(eventId)
    .onSnapshot(
      snap => onUpdate(snap.exists() ? toEvent(snap) : null),
      onError,
    );
}

export function subscribeAttendees(
  eventId: string,
  onUpdate: (list: Attendee[]) => void,
  onError: (e: Error) => void,
) {
  return attendees()
    .where('eventId', '==', eventId)
    .limit(50)
    .onSnapshot(
      snap => onUpdate(snap.docs.map(d => d.data() as Attendee)),
      onError,
    );
}

export function subscribeMyEventIds(
  uid: string,
  onUpdate: (ids: Set<string>) => void,
  onError: (e: Error) => void,
) {
  return attendees()
    .where('uid', '==', uid)
    .onSnapshot(
      snap => onUpdate(new Set(snap.docs.map(d => d.data().eventId as string))),
      onError,
    );
}

export async function setGoing(
  profile: UserProfile,
  eventId: string,
  going: boolean,
): Promise<void> {
  const ref = attendees().doc(`${eventId}_${profile.uid}`);
  await firestore().runTransaction(async tx => {
    const current = await tx.get(ref);
    if (current.exists() === going) {
      return;
    }
    if (going) {
      tx.set(ref, {
        eventId,
        uid: profile.uid,
        username: getUsername(profile),
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
    } else {
      tx.delete(ref);
    }
    tx.update(events().doc(eventId), {
      goingCount: firestore.FieldValue.increment(going ? 1 : -1),
    });
  });
}

export function setEventCancelled(eventId: string, cancelled: boolean) {
  return events().doc(eventId).update({ cancelled });
}
