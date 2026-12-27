import React from 'react';
import { Text, View } from 'react-native';
import { bandStyles as s } from '../screens/bandStyles';
import { Band } from '../services/bands';
import { Chip } from './common';

/** Kullanıcının birden fazla grubu varsa hangisi adına işlem yaptığını seçtirir. */
export default function BandPicker({
  bands,
  selectedId,
  onSelect,
}: {
  bands: Band[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  if (bands.length < 2) {
    return null;
  }
  return (
    <>
      <Text style={s.label}>Grup</Text>
      <View style={s.chipWrap}>
        {bands.map(b => (
          <Chip
            key={b.id}
            label={b.name}
            active={b.id === selectedId}
            onPress={() => onSelect(b.id)}
          />
        ))}
      </View>
    </>
  );
}
