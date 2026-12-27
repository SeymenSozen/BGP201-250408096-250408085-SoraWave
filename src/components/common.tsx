import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { bandStyles as s } from '../screens/bandStyles';
import { socialStyles as x } from './socialStyles';

export function Header({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={s.topBar}>
      {onBack && (
        <TouchableOpacity
          style={s.backButton}
          hitSlop={12}
          accessibilityRole="button"
          onPress={onBack}>
          <Text style={s.backText}>← Geri</Text>
        </TouchableOpacity>
      )}
      <Text style={s.screenTitle} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Loading() {
  return (
    <View style={s.loaderWrap}>
      <ActivityIndicator color="#FFFFFF" />
    </View>
  );
}

export function Empty({
  emoji,
  title,
  desc,
  action,
  onAction,
}: {
  emoji?: string;
  title: string;
  desc?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={s.emptyBox}>
      {emoji ? <Text style={s.emptyEmoji}>{emoji}</Text> : null}
      <Text style={s.emptyTitle}>{title}</Text>
      {desc ? <Text style={s.emptyDesc}>{desc}</Text> : null}
      {action ? (
        <TouchableOpacity style={[s.smallWhiteBtn, s.mt14]} onPress={onAction}>
          <Text style={s.smallWhiteBtnText}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[s.chip, active && s.chipActive]}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}>
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={x.chipRowWrap}
      contentContainerStyle={x.chipRow}>
      {children}
    </ScrollView>
  );
}

export function Avatar({
  name,
  photo,
  size = 38,
}: {
  name: string;
  photo?: string | null;
  size?: number;
}) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (photo) {
    return (
      <Image
        source={{ uri: photo }}
        accessibilityLabel={`${name} fotoğrafı`}
        style={[s.memberAvatar, round]}
      />
    );
  }
  return (
    <View style={[s.memberAvatar, round]}>
      <Text style={[s.memberAvatarText, { fontSize: size * 0.4 }]}>
        {(name || '?')[0].toLocaleUpperCase('tr-TR')}
      </Text>
    </View>
  );
}

/** Görseli kendi en-boy oranında gösterir; aşırı uzun olanları kırpar. */
export function Photo({ uri, label }: { uri: string; label: string }) {
  const [ratio, setRatio] = useState(4 / 3);
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={label}
      resizeMode="cover"
      style={[x.image, { aspectRatio: ratio }]}
      onLoad={e => {
        const { width, height } = e.nativeEvent.source;
        if (width && height) {
          setRatio(Math.min(1.91, Math.max(0.75, width / height)));
        }
      }}
    />
  );
}
