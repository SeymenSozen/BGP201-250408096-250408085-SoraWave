import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { Chip, ChipRow, Empty, Header, Loading } from '../components/common';
import PostCard from '../components/PostCard';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { describeError } from '../services/errors';
import { Post, subscribeFeed, subscribePostsOfBands } from '../services/posts';
import { bandStyles as s } from './bandStyles';

export default function FeedScreen({
  nav,
  onDiscover,
}: {
  nav: Nav;
  onDiscover: () => void;
}) {
  const { profile, followed } = useSocial();
  const [onlyFollowed, setOnlyFollowed] = useState(false);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Takip listesi yalnızca "Takip ettiklerin" açıkken aboneliği etkiler.
  const followedKey = useMemo(
    () => (onlyFollowed ? [...followed].sort().join(',') : null),
    [followed, onlyFollowed],
  );

  useEffect(() => {
    setPosts(null);
    setError(null);
    const onError = (e: Error) => setError(describeError(e));
    return followedKey === null
      ? subscribeFeed(setPosts, onError)
      : subscribePostsOfBands(
          followedKey ? followedKey.split(',') : [],
          setPosts,
          onError,
        );
  }, [followedKey]);

  let empty;
  if (error) {
    empty = <Empty title="Akış yüklenemedi" desc={error} />;
  } else if (!posts) {
    empty = <Loading />;
  } else if (onlyFollowed) {
    empty = (
      <Empty
        emoji="👀"
        title="Takip ettiklerinden gönderi yok"
        desc="Grupları takip et, paylaşımları burada görünsün."
        action="Grupları keşfet"
        onAction={onDiscover}
      />
    );
  } else {
    empty = (
      <Empty
        emoji="🎶"
        title="Henüz gönderi yok"
        desc={
          profile.role === 'musician'
            ? 'İlk gönderiyi sen paylaş.'
            : 'Gruplar paylaşım yaptığında burada göreceksin.'
        }
      />
    );
  }

  return (
    <View style={x.root}>
      <Header
        title="SoraWave"
        right={
          profile.role === 'musician' ? (
            <TouchableOpacity
              style={s.smallWhiteBtn}
              onPress={() => nav.push({ name: 'createPost' })}>
              <Text style={s.smallWhiteBtnText}>Paylaş</Text>
            </TouchableOpacity>
          ) : null
        }
      />
      <ChipRow>
        <Chip
          label="Tümü"
          active={!onlyFollowed}
          onPress={() => setOnlyFollowed(false)}
        />
        <Chip
          label="Takip ettiklerin"
          active={onlyFollowed}
          onPress={() => setOnlyFollowed(true)}
        />
      </ChipRow>
      <FlatList
        data={error ? [] : posts ?? []}
        keyExtractor={p => p.id}
        renderItem={({ item }) => <PostCard post={item} nav={nav} />}
        ListEmptyComponent={<View style={x.statePad}>{empty}</View>}
      />
    </View>
  );
}
