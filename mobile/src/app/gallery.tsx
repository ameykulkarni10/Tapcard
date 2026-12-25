// Internal preview of every design (not linked from the menu).
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { FUN } from '../lib/core';
import { LiveCard } from '../ui/cards/LiveCard';

export default function Gallery(){
  const p = {name: 'Sara Al Mansoori', title: 'Head of Partnerships', org: 'Horizon Expo', tel: '+971 50 123 4567', email: 'sara@horizon.example'};
  return <ScrollView contentContainerStyle={{flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 14, backgroundColor: '#e9e9e6'}}>
    {Object.values(FUN).map(d => <View key={d.id} style={{width: 300}}><LiveCard p={{...p, t: d.id}} live /><Text style={{fontSize: 12, marginTop: 4}}>{d.cat} · {d.label}</Text></View>)}
  </ScrollView>;
}
