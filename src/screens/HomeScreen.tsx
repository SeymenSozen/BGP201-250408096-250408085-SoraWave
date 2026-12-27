import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { socialStyles as x } from '../components/socialStyles';
import { SocialProvider } from '../context/SocialContext';
import { Nav, Route } from '../navigation/types';
import { UserProfile } from '../services/auth';
import { stopSample } from '../services/samples';
import AddSampleScreen from './AddSampleScreen';
import BandDetailScreen from './BandDetailScreen';
import BandProfileScreen from './BandProfileScreen';
import CreateBandScreen from './CreateBandScreen';
import CreateEventScreen from './CreateEventScreen';
import CreatePostScreen from './CreatePostScreen';
import DiscoverScreen from './DiscoverScreen';
import EditMusicianScreen from './EditMusicianScreen';
import EventDetailScreen from './EventDetailScreen';
import EventsScreen from './EventsScreen';
import FeedScreen from './FeedScreen';
import JoinBandScreen from './JoinBandScreen';
import MusicianHomeScreen from './MusicianHomeScreen';
import PostDetailScreen from './PostDetailScreen';
import ProfileScreen from './ProfileScreen';

type Tab = 'feed' | 'events' | 'discover' | 'bands' | 'profile';

const LABELS: Record<Tab, string> = {
  feed: 'Akış',
  events: 'Konserler',
  discover: 'Keşfet',
  bands: 'Gruplarım',
  profile: 'Profil',
};

const TABS: Record<UserProfile['role'], Tab[]> = {
  musician: ['feed', 'events', 'discover', 'bands', 'profile'],
  listener: ['feed', 'events', 'discover', 'profile'],
};

// Bu ekranlar güvenli alanı kendileri uygular.
const OWN_SAFE_AREA = new Set<Route['name']>([
  'manageBand',
  'createBand',
  'joinBand',
]);

let nextKey = 1;

export default function HomeScreen({ profile }: { profile: UserProfile }) {
  const [tab, setTab] = useState<Tab>('feed');
  const [visited, setVisited] = useState<Tab[]>(['feed']);
  const [stack, setStack] = useState<{ key: number; route: Route }[]>([]);

  const nav = useMemo<Nav>(() => {
    const entry = (route: Route) => ({ key: nextKey++, route });
    return {
      push: route => {
        // Alttaki ekran açık kaldığı için çalan şarkı burada susturulur.
        stopSample();
        setStack(prev => [...prev, entry(route)]);
      },
      replace: route => setStack(prev => [...prev.slice(0, -1), entry(route)]),
      pop: () => setStack(prev => prev.slice(0, -1)),
    };
  }, []);

  const openTab = useCallback((next: Tab) => {
    setTab(next);
    setVisited(prev => (prev.includes(next) ? prev : [...prev, next]));
  }, []);

  // Android geri tuşu: önce üstteki ekran, sonra ilk sekme, sonra çıkış.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 0) {
        nav.pop();
        return true;
      }
      if (tab !== 'feed') {
        openTab('feed');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, tab, nav, openTab]);

  const renderTab = (key: Tab) => {
    switch (key) {
      case 'feed':
        return <FeedScreen nav={nav} onDiscover={() => openTab('discover')} />;
      case 'events':
        return <EventsScreen nav={nav} />;
      case 'discover':
        return <DiscoverScreen nav={nav} />;
      case 'bands':
        return <MusicianHomeScreen nav={nav} />;
      case 'profile':
        return (
          <ProfileScreen nav={nav} onBrowseEvents={() => openTab('events')} />
        );
    }
  };

  const renderRoute = (route: Route) => {
    switch (route.name) {
      case 'event':
        return (
          <EventDetailScreen
            eventId={route.eventId}
            justCreated={route.justCreated}
            nav={nav}
          />
        );
      case 'post':
        return <PostDetailScreen postId={route.postId} nav={nav} />;
      case 'band':
        return <BandProfileScreen bandId={route.bandId} nav={nav} />;
      case 'manageBand':
        return (
          <BandDetailScreen
            profile={profile}
            bandId={route.bandId}
            onBack={nav.pop}
            nav={nav}
          />
        );
      case 'createBand':
        return (
          <CreateBandScreen
            profile={profile}
            onBack={nav.pop}
            onCreated={band =>
              nav.replace({ name: 'manageBand', bandId: band.id })
            }
          />
        );
      case 'joinBand':
        return (
          <JoinBandScreen
            profile={profile}
            onBack={nav.pop}
            onJoined={bandId => nav.replace({ name: 'manageBand', bandId })}
          />
        );
      case 'createEvent':
        return <CreateEventScreen bandId={route.bandId} nav={nav} />;
      case 'createPost':
        return (
          <CreatePostScreen
            bandId={route.bandId}
            eventId={route.eventId}
            nav={nav}
          />
        );
      case 'addSample':
        return <AddSampleScreen bandId={route.bandId} nav={nav} />;
      case 'editMusician':
        return <EditMusicianScreen nav={nav} />;
    }
  };

  const covered = stack.length > 0;

  return (
    <SocialProvider profile={profile}>
      <View style={x.root}>
        {/* Üstteki ekran açıkken alttakiler kaydırma konumunu korur. */}
        <SafeAreaView
          style={[x.root, covered && x.hidden]}
          edges={['top', 'bottom']}>
          <View style={x.root}>
            {visited.map(key => (
              <View key={key} style={[x.layer, key !== tab && x.hidden]}>
                {renderTab(key)}
              </View>
            ))}
          </View>
          <View style={x.tabBar} accessibilityRole="tablist">
            {TABS[profile.role].map(key => {
              const active = key === tab;
              return (
                <TouchableOpacity
                  key={key}
                  style={x.tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => openTab(key)}>
                  {active && <View style={x.tabMark} />}
                  <Text
                    style={[x.tabText, active && x.tabTextActive]}
                    numberOfLines={1}>
                    {LABELS[key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>

        {stack.map(({ key, route }, i) => (
          <View
            key={key}
            style={[x.layer, i !== stack.length - 1 && x.hidden]}>
            {OWN_SAFE_AREA.has(route.name) ? (
              renderRoute(route)
            ) : (
              <SafeAreaView style={x.root} edges={['top', 'bottom']}>
                <KeyboardAvoidingView style={x.root} behavior="padding">
                  {renderRoute(route)}
                </KeyboardAvoidingView>
              </SafeAreaView>
            )}
          </View>
        ))}
      </View>
    </SocialProvider>
  );
}
