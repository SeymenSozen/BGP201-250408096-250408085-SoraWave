import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { UserProfile } from '../services/auth';
import { Band, subscribeMyBands } from '../services/bands';
import { describeError } from '../services/errors';
import {
  ConcertEvent,
  setGoing,
  subscribeMyEventIds,
  subscribeUpcomingEvents,
} from '../services/events';
import { setFollowing, subscribeFollowedBandIds } from '../services/follows';
import { setLiked, subscribeMyLikedPostIds } from '../services/posts';

interface Social {
  profile: UserProfile;
  myBands: Band[];
  bandsLoaded: boolean;
  events: ConcertEvent[];
  eventsLoaded: boolean;
  eventsError: string | null;
  followed: Set<string>;
  going: Set<string>;
  liked: Set<string>;
  toggleFollow: (bandId: string) => void;
  toggleGoing: (eventId: string) => void;
  toggleLike: (postId: string) => void;
}

const SocialContext = createContext<Social | null>(null);

export function useSocial(): Social {
  const value = useContext(SocialContext);
  if (!value) {
    throw new Error('useSocial, SocialProvider içinde kullanılmalı.');
  }
  return value;
}

const EMPTY = new Set<string>();

export function SocialProvider({
  profile,
  children,
}: {
  profile: UserProfile;
  children: React.ReactNode;
}) {
  const { uid } = profile;
  const [myBands, setMyBands] = useState<Band[]>([]);
  const [bandsLoaded, setBandsLoaded] = useState(false);
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(EMPTY);
  const [going, setGoingIds] = useState<Set<string>>(EMPTY);
  const [liked, setLikedIds] = useState<Set<string>>(EMPTY);
  const inFlight = useRef(new Set<string>());

  useEffect(() => {
    const warn = (e: Error) => console.warn('Sosyal veri alınamadı:', e.message);
    const unsubs = [
      subscribeUpcomingEvents(
        list => {
          setEvents(list);
          setEventsError(null);
          setEventsLoaded(true);
        },
        e => {
          setEventsError(describeError(e));
          setEventsLoaded(true);
        },
      ),
      subscribeFollowedBandIds(uid, setFollowed, warn),
      subscribeMyEventIds(uid, setGoingIds, warn),
      subscribeMyLikedPostIds(uid, setLikedIds, warn),
      subscribeMyBands(
        uid,
        list => {
          setMyBands(list);
          setBandsLoaded(true);
        },
        e => {
          warn(e);
          setBandsLoaded(true);
        },
      ),
    ];
    return () => unsubs.forEach(unsub => unsub());
  }, [uid]);

  // Aynı öğeye arka arkaya basılınca ikinci istek gönderilmez.
  const runOnce = useCallback(async (key: string, job: () => Promise<void>) => {
    if (inFlight.current.has(key)) {
      return;
    }
    inFlight.current.add(key);
    try {
      await job();
    } catch (e) {
      Alert.alert('İşlem başarısız', describeError(e));
    } finally {
      inFlight.current.delete(key);
    }
  }, []);

  const value = useMemo<Social>(
    () => ({
      profile,
      myBands,
      bandsLoaded,
      events,
      eventsLoaded,
      eventsError,
      followed,
      going,
      liked,
      toggleFollow: id =>
        runOnce(`f${id}`, () => setFollowing(uid, id, !followed.has(id))),
      toggleGoing: id =>
        runOnce(`g${id}`, () => setGoing(profile, id, !going.has(id))),
      toggleLike: id =>
        runOnce(`l${id}`, () => setLiked(uid, id, !liked.has(id))),
    }),
    [
      profile,
      uid,
      myBands,
      bandsLoaded,
      events,
      eventsLoaded,
      eventsError,
      followed,
      going,
      liked,
      runOnce,
    ],
  );

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}
