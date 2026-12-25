import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { tap } from './kit';
import { F, OR, useColors } from './theme';

export function MeetBanner({ id, style }: { id?: string; style?: any }){
  const c = useColors();
  return <Pressable onPress={() => { tap('medium'); router.navigate(id ? {pathname: '/meeting', params: {id}} : '/meeting'); }}
    style={({ pressed }) => [{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: c.orSoft, borderWidth: 1, borderColor: OR + '44', transform: [{scale: pressed ? .98 : 1}]}, style]}>
    <View style={{width: 46, height: 46, borderRadius: 23, backgroundColor: OR, alignItems: 'center', justifyContent: 'center'}}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round"><Path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v4" /></Svg>
    </View>
    <View style={{flex: 1}}>
      <Text style={{fontFamily: F.b, fontSize: 16, color: c.ink}}>{id ? 'Start a meeting' : 'Start instant meeting'}</Text>
      <Text style={{fontFamily: F.r, fontSize: 13, color: c.mute}}>Live transcript and a summary with action items</Text>
    </View>
    <Text style={{color: OR, fontSize: 26}}>›</Text>
  </Pressable>;
}
