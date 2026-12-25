// First launch: what Tappio does, then create your card or restore a backup.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../lib/store';
import { CardFace } from '../ui/CardView';
import { Btn } from '../ui/kit';
import { F, OR } from '../ui/theme';

const POINTS = [
  ['Share in a second', 'People scan your QR code and save you. They don\'t need the app.'],
  ['Capture every lead', 'Scan cards and event badges, rate leads and set follow-ups.'],
  ['Private by design', 'No account and no servers. Everything stays on your phone.'],
];
export default function Welcome(){
  const insets = useSafeAreaInsets(), setPrefs = useApp(s => s.setPrefs);
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, {toValue: 1, duration: 700, useNativeDriver: true}).start(); }, []);
  const done = (to: '/edit' | '/settings') => { setPrefs({onboarded: true}); router.replace('/'); setTimeout(() => router.navigate(to), 50); };
  return <View style={[s.wrap, {paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20}]}>
    <LinearGradient colors={['#2a1408', '#0c0c0d']} style={StyleSheet.absoluteFill} start={{x: .5, y: 0}} end={{x: .5, y: .6}} />
    <Animated.View style={{opacity: a, transform: [{translateY: a.interpolate({inputRange: [0, 1], outputRange: [30, 0]})}, {rotate: '-6deg'}], marginHorizontal: 30, marginTop: 10}}>
      <CardFace p={{name: 'Your name', title: 'Your job title', org: 'Your company', tel: '+971 50 000 0000', email: 'you@company.com', t: 'sunny'}} live />
    </Animated.View>
    <View style={{marginTop: 'auto', paddingHorizontal: 24}}>
      <Text style={s.h}>Your business card,{'\n'}<Text style={{color: OR}}>reimagined.</Text></Text>
      {POINTS.map(([t, d], i) => <Animated.View key={t} style={[s.pt, {opacity: a, transform: [{translateY: a.interpolate({inputRange: [0, 1], outputRange: [20 + i * 10, 0]})}]}]}>
        <View style={s.dot}><Text style={{color: '#fff', fontFamily: F.xb, fontSize: 13}}>{i + 1}</Text></View>
        <View style={{flex: 1}}><Text style={s.t}>{t}</Text><Text style={s.d}>{d}</Text></View>
      </Animated.View>)}
      <Btn label="Create my card" onPress={() => done('/edit')} style={{marginTop: 22}} />
      <Btn kind="ghost" color="#f2f2f0" label="Restore from a backup" onPress={() => done('/settings')} style={{marginTop: 6}} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  wrap: {flex: 1, backgroundColor: '#0c0c0d'},
  h: {fontFamily: F.xb, fontSize: 36, lineHeight: 38, letterSpacing: -1.6, color: '#f2f2f0', marginBottom: 18},
  pt: {flexDirection: 'row', gap: 14, alignItems: 'flex-start', marginBottom: 14},
  dot: {width: 28, height: 28, borderRadius: 14, backgroundColor: OR, alignItems: 'center', justifyContent: 'center', marginTop: 2},
  t: {fontFamily: F.b, fontSize: 16, color: '#f2f2f0'},
  d: {fontFamily: F.r, fontSize: 14, lineHeight: 19, color: '#a8a8a6', marginTop: 2},
});
