import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Empty, Header, Loading } from '../components/common';
import PostCard from '../components/PostCard';
import { socialStyles as x } from '../components/socialStyles';
import { useSocial } from '../context/SocialContext';
import { Nav } from '../navigation/types';
import { toEpochMs } from '../services/bands';
import { describeError } from '../services/errors';
import {
  addComment,
  Comment,
  deleteComment,
  Post,
  subscribeComments,
  subscribePost,
} from '../services/posts';
import { timeAgo } from '../utils/date';
import { bandStyles as s } from './bandStyles';

export default function PostDetailScreen({
  postId,
  nav,
}: {
  postId: string;
  nav: Nav;
}) {
  const { profile } = useSocial();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onError = (e: Error) => {
      setError(describeError(e));
      setLoading(false);
    };
    const unsubs = [
      subscribePost(
        postId,
        p => {
          setPost(p);
          setLoading(false);
        },
        onError,
      ),
      subscribeComments(postId, setComments, onError),
    ];
    return () => unsubs.forEach(unsub => unsub());
  }, [postId]);

  const send = async () => {
    setSending(true);
    try {
      await addComment(profile, postId, text);
      setText('');
    } catch (e) {
      Alert.alert('Yorum gönderilemedi', describeError(e));
    } finally {
      setSending(false);
    }
  };

  const remove = (comment: Comment) =>
    Alert.alert('Yorumu sil', 'Yorumun silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          deleteComment(postId, comment.id).catch(e =>
            Alert.alert('Silinemedi', describeError(e)),
          ),
      },
    ]);

  if (loading || !post) {
    return (
      <View style={x.root}>
        <Header title="Gönderi" onBack={nav.pop} />
        <View style={x.statePad}>
          {loading ? (
            <Loading />
          ) : (
            <Empty title="Gönderi bulunamadı" desc={error ?? undefined} />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={x.root}>
      <Header title="Gönderi" onBack={nav.pop} />
      <FlatList
        data={comments}
        keyExtractor={c => c.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <PostCard post={post} nav={nav} onDeleted={nav.pop} />
        }
        ListEmptyComponent={
          <View style={x.statePad}>
            <Text style={s.emptyDesc}>{error ?? 'İlk yorumu sen yaz.'}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={x.comment}>
            <View style={x.commentHead}>
              <Text style={s.memberInstrument}>
                @{item.username} • {timeAgo(toEpochMs(item.createdAt))}
              </Text>
              {item.uid === profile.uid && (
                <TouchableOpacity hitSlop={12} onPress={() => remove(item)}>
                  <Text style={s.cancelLinkText}>Sil</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={x.names}>{item.text}</Text>
          </View>
        )}
      />
      <View style={x.commentBar}>
        <TextInput
          style={[s.input, x.commentInput]}
          placeholder="Yorum yaz"
          placeholderTextColor="#888888"
          multiline
          maxLength={500}
          value={text}
          onChangeText={setText}
        />
        <TouchableOpacity
          style={[
            s.smallWhiteBtn,
            x.commentSend,
            (!text.trim() || sending) && x.disabled,
          ]}
          disabled={!text.trim() || sending}
          onPress={send}>
          <Text style={s.smallWhiteBtnText}>Gönder</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
