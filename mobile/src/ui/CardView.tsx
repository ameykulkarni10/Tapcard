// The visiting card itself: gradient face (front) and QR (back), with a tap-to-flip animation.
import React, { useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { Card, cardLink, hasProfile, initials, themeOf } from '../lib/core';
import { F } from './theme';
import { tap } from './kit';

export function CardFace({ p, compact, lang = 'en' }: { p: Partial<Card>; compact?: boolean; lang?: 'en' | 'ar' }){
  const [, , c1, c2, ink, sub] = themeOf(p as Card);
  const light = ink !== '#ffffff';
  const ar = lang === 'ar' && !!(p.na || p.ta || p.oa);
  const name = ar ? (p.na || p.name) : p.name, title = ar ? (p.ta || p.title) : p.title, org = ar ? (p.oa || p.org) : p.org;
  return <LinearGradient colors={[c1, c2]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={[s.card, compact && s.compact]}>
    <LinearGradient colors={[light ? '#ffffff88' : '#ffffff22', '#ffffff00']} start={{x: 0, y: 0}} end={{x: .7, y: .6}} style={StyleSheet.absoluteFill} />
    <View style={[s.row, ar && {flexDirection: 'row-reverse'}]}>
      {p.logo
        ? <Image source={{uri: p.logo}} style={[s.mono, compact && s.monoS, {backgroundColor: '#fff'}]} resizeMode="contain" />
        : <View style={[s.mono, compact && s.monoS, {backgroundColor: light ? ink : '#ffffff'}]}><Text style={{fontFamily: F.b, fontSize: compact ? 12 : 16, color: light ? '#fff' : c2}}>{initials(p.name)}</Text></View>}
      {!!org && !compact && <View style={[s.chip, {borderColor: light ? '#00000022' : '#ffffff33'}]}><Text numberOfLines={1} style={{fontFamily: F.sb, fontSize: compact ? 10 : 12, color: ink}}>{org}</Text></View>}
    </View>
    <View style={{marginTop: 'auto'}}>
      <Text numberOfLines={1} style={{fontFamily: F.xb, fontSize: compact ? 12 : 26, letterSpacing: -.8, color: ink, textAlign: ar ? 'right' : 'left'}}>{name || 'Your name'}</Text>
      {!compact && !ar && !!p.na && <Text style={{fontFamily: F.sb, fontSize: 15, color: sub, marginTop: 2}}>{p.na}</Text>}
      {!compact && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 15, color: sub, marginTop: 2, textAlign: ar ? 'right' : 'left'}}>{title || (org ? '' : 'Job title · Company')}</Text>}
      {!compact && <View style={{marginTop: 10, gap: 3}}>
        {[p.tel, p.email, p.url].filter(Boolean).map((v, i) => <Text key={i} numberOfLines={1} style={{fontFamily: F.m, fontSize: 13, color: light ? '#2a302d' : '#f1f4f9'}}>{v}</Text>)}
      </View>}
    </View>
  </LinearGradient>;
}

export function FlipCard({ p }: { p: Card }){
  const [back, setBack] = useState(false);
  const a = useRef(new Animated.Value(0)).current;
  const flip = () => { tap('medium'); Animated.spring(a, {toValue: back ? 0 : 1, useNativeDriver: true, friction: 8, tension: 40}).start(); setBack(!back); };
  const rot = (o: number) => a.interpolate({inputRange: [0, 1], outputRange: [o + 'deg', o + 180 + 'deg']});
  const link = hasProfile(p) ? cardLink(p) : '';
  return <Pressable onPress={flip} accessibilityLabel={back ? 'Show card' : 'Show QR code'}>
    <Animated.View style={{transform: [{perspective: 1200}, {rotateY: rot(0)}], backfaceVisibility: 'hidden'}}>
      <CardFace p={p} />
    </Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, {transform: [{perspective: 1200}, {rotateY: rot(180)}], backfaceVisibility: 'hidden'}]}>
      <View style={[s.card, s.qrFace]}>
        {link ? <QRCode value={link} size={170} ecl="M" /> : <Text style={{fontFamily: F.sb, color: '#555', textAlign: 'center'}}>Add your name to get a QR code</Text>}
        <Text style={{fontFamily: F.sb, fontSize: 13, color: '#666', marginTop: 10}}>Scan to save my contact</Text>
      </View>
    </Animated.View>
  </Pressable>;
}

const s = StyleSheet.create({
  card: {aspectRatio: 1.6, borderRadius: 24, padding: 20, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOpacity: .18, shadowRadius: 18, shadowOffset: {width: 0, height: 10}},
  compact: {borderRadius: 14, padding: 10, elevation: 2},
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  mono: {width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center'},
  monoS: {width: 26, height: 26, borderRadius: 13},
  chip: {borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, maxWidth: '60%'},
  qrFace: {backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center'},
});
