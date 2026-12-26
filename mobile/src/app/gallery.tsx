// Internal preview of the designs (not linked from the menu). ?only=id,id shows just those.
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { FUN } from '../lib/core';
import { LiveCard } from '../ui/cards/LiveCard';

export default function Gallery(){
  const { only } = useLocalSearchParams<{ only?: string }>();
  const ids = only ? only.split(',') : Object.keys(FUN);
  const p = {name: 'Sara Al Mansoori', title: 'Head of Partnerships', org: 'Horizon Expo', tel: '+971 50 123 4567', email: 'sara@horizon.example'};
  return <ScrollView contentContainerStyle={{flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 14}}>
    {ids.filter(id => FUN[id]).map(id => <View key={id} nativeID={'card-' + id} style={{width: 300}}><LiveCard p={{...p, t: id}} live />{!only && <Text style={{fontSize: 12, marginTop: 4}}>{FUN[id].cat} · {FUN[id].label}</Text>}</View>)}
  </ScrollView>;
}
