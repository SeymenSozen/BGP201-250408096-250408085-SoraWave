import React, { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { bandStyles as s } from '../screens/bandStyles';
import { subscribeBand, toEpochMs } from '../services/bands';
import { describeError } from '../services/errors';
import { deletePost, Post } from '../services/posts';
import { timeAgo } from '../utils/date';
import { Avatar, Photo } from './common';
import { socialStyles as x } from './socialStyles';

export default function PostCard({
  post,
  nav,
  onDeleted,
}: {
  post: Post;
  nav: Nav;
  onDeleted?: () => void;
}) {
  const { profile, myBands, liked, toggleLike } = useSocial();
  const [photo, setPhoto] = useState<string | null>(null);

  // Gönderide yalnızca grup adı saklanır; güncel fotoğraf gruptan okunur.
  useEffect(
    () => subscribeBand(post.bandId, band => setPhoto(band?.photo ?? null)),
    [post.bandId],
  );

  const isLiked = liked.has(post.id);
  const canDelete =
    post.authorUid === profile.uid ||
    myBands.some(b => b.id === post.bandId && b.ownerId === profile.uid);

  const confirmDelete = () =>
    Alert.alert('Gönderiyi sil', 'Bu gönderi kalıcı olarak silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePost(post.id);
            onDeleted?.();
          } catch (e) {
            Alert.alert('Silinemedi', describeError(e));
          }
        },
      },
    ]);

  return (
    <View style={x.post}>
      <TouchableOpacity
        style={x.postHeader}
        onPress={() => nav.push({ name: 'band', bandId: post.bandId })}>
        <Avatar name={post.bandName} photo={photo} />
        <View style={s.flex1}>
          <Text style={s.memberName}>{post.bandName}</Text>
          <Text style={s.memberInstrument}>
            @{post.authorUsername} • {timeAgo(toEpochMs(post.createdAt))}
          </Text>
        </View>
      </TouchableOpacity>

      {post.text ? <Text style={x.postText}>{post.text}</Text> : null}
      {post.image ? (
        <View style={x.postImage}>
          <Photo uri={post.image} label={`${post.bandName} gönderisi`} />
        </View>
      ) : null}
      {post.eventId ? (
        <TouchableOpacity
          style={x.postEvent}
          onPress={() => nav.push({ name: 'event', eventId: post.eventId! })}>
          <Text style={x.postEventText} numberOfLines={1}>
            {post.eventTitle}
          </Text>
          <Text style={x.actionText}>Konseri gör ›</Text>
        </TouchableOpacity>
      ) : null}

      <View style={x.postActions}>
        <TouchableOpacity
          style={x.action}
          accessibilityRole="button"
          accessibilityState={{ selected: isLiked }}
          onPress={() => toggleLike(post.id)}>
          <Text style={[x.actionText, isLiked && x.actionActive]}>
            {isLiked ? '♥ Beğendin' : '♡ Beğen'}
            {post.likeCount > 0 ? ` ${post.likeCount}` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={x.action}
          onPress={() => nav.push({ name: 'post', postId: post.id })}>
          <Text style={x.actionText}>
            Yorumlar{post.commentCount > 0 ? ` ${post.commentCount}` : ''}
          </Text>
        </TouchableOpacity>
        <View style={x.spacer} />
        {canDelete && (
          <TouchableOpacity style={x.action} onPress={confirmDelete}>
            <Text style={x.dangerText}>Sil</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
