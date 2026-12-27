import React, { useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { bandStyles as s } from '../screens/bandStyles';
import { describeError } from '../services/errors';
import { pickImage } from '../services/images';
import { Photo } from './common';
import { socialStyles as x } from './socialStyles';

export default function ImageField({
  value,
  onChange,
  label,
}: {
  value: string | null;
  onChange: (uri: string | null) => void;
  label: string;
}) {
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    setBusy(true);
    try {
      const uri = await pickImage();
      if (uri) {
        onChange(uri);
      }
    } catch (e) {
      Alert.alert('Görsel eklenemedi', describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.mt14}>
      {value ? (
        <View style={x.roundedImage}>
          <Photo uri={value} label={label} />
        </View>
      ) : null}
      <View style={[s.inlineRow, s.mt10]}>
        <TouchableOpacity
          style={[s.smallDarkBtn, s.flex1]}
          disabled={busy}
          onPress={pick}>
          <Text style={s.smallDarkBtnText}>
            {value ? 'Görseli değiştir' : label}
          </Text>
        </TouchableOpacity>
        {value ? (
          <TouchableOpacity
            style={s.smallDarkBtn}
            onPress={() => onChange(null)}>
            <Text style={x.dangerText}>Kaldır</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
