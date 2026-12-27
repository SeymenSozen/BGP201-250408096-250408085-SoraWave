import React from 'react';
import { View } from 'react-native';
import { Nav } from '../navigation/types';
import { Empty, Header, Loading } from './common';
import { socialStyles as x } from './socialStyles';

export default function NeedsBand({
  title,
  loaded,
  nav,
}: {
  title: string;
  loaded: boolean;
  nav: Nav;
}) {
  return (
    <View style={x.root}>
      <Header title={title} onBack={nav.pop} />
      <View style={x.statePad}>
        {loaded ? (
          <Empty
            emoji="🎸"
            title="Önce bir gruba ihtiyacın var"
            desc="Konser ve gönderiler grup adına paylaşılır."
            action="Grup kur"
            onAction={() => nav.replace({ name: 'createBand' })}
          />
        ) : (
          <Loading />
        )}
      </View>
    </View>
  );
}
