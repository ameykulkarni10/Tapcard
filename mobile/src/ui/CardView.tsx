// The visiting card: a premium face (gradient, ripple pattern, light sheen) and a branded QR back.
// Drag to tilt it in 3D, tap to flip.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { Card, cardLink, funOf, hasProfile, initials, themeOf } from '../lib/core';
import { FunFace, Look } from './FunCard';
import { F, OR } from './theme';
import { tap } from './kit';

const ICONS: Record<string, string> = {
  tel: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
  email: 'M3 5h18v14H3zM3 7l9 6 9-6',
  url: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
};
const Ico = ({ k, color }: { k: string; color: string }) => <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d={ICONS[k]} /></Svg>;

// Light band that sweeps across the card every few seconds
function Sheen({ light }: { light: boolean }){
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.delay(2600), Animated.timing(x, {toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true}), Animated.timing(x, {toValue: 0, duration: 0, useNativeDriver: true})]));
    loop.start(); return () => loop.stop();
  }, []);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {transform: [{translateX: x.interpolate({inputRange: [0, 1], outputRange: [-420, 420]})}, {rotate: '18deg'}]}]}>
    <LinearGradient colors={['#ffffff00', light ? '#ffffff99' : '#ffffff2e', '#ffffff00']} start={{x: 0, y: .5}} end={{x: 1, y: .5}} style={{position: 'absolute', top: -80, bottom: -80, left: '35%', width: 90}} />
  </Animated.View>;
}

export function CardFace({ p, compact, lang = 'en', live, look }: { p: Partial<Card>; compact?: boolean; lang?: 'en' | 'ar'; live?: boolean; look?: Look }){
  const fn = funOf(p);
  if(fn) return <FunFace p={p} f={fn} look={look} small={compact} />;
  const [, , c1, c2, ink, sub, brand] = themeOf(p as Card);
  const light = ink !== '#ffffff';
  const accent = (p.t || 'titanium') === 'titanium' ? OR : brand === c1 || brand === c2 ? (light ? ink : '#ffffff') : brand;
  const ar = lang === 'ar' && !!(p.na || p.ta || p.oa);
  const name = ar ? (p.na || p.name) : p.name, title = ar ? (p.ta || p.title) : p.title, org = ar ? (p.oa || p.org) : p.org;
  const line = light ? '#00000014' : '#ffffff1f';
  if(compact) return <LinearGradient colors={[c1, c2]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={[s.card, s.compact]}>
    <View style={[s.monoS, {backgroundColor: light ? ink : '#ffffff'}]}><Text style={{fontFamily: F.b, fontSize: 10, color: light ? '#fff' : c2}}>{initials(p.name)}</Text></View>
    <Text numberOfLines={1} style={{marginTop: 'auto', fontFamily: F.xb, fontSize: 12, letterSpacing: -.4, color: ink}}>{name || 'Your name'}</Text>
    <View style={{height: 3, width: 22, borderRadius: 2, backgroundColor: accent, marginTop: 4}} />
  </LinearGradient>;
  const rows = ([['tel', p.tel], ['email', p.email], ['url', p.na ? '' : p.url]] as const).filter(r => r[1]);
  return <LinearGradient colors={[c1, c2]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={s.card}>
    {/* brand ripple pattern + glow, echoing the Tappio mark */}
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 320 200" preserveAspectRatio="none">
      <Defs><RadialGradient id="g" cx="1" cy="0" r="1"><Stop offset="0" stopColor={light ? '#ffffff' : accent} stopOpacity={light ? .7 : .35} /><Stop offset="1" stopColor={c2} stopOpacity={0} /></RadialGradient></Defs>
      <Rect width="320" height="200" fill="url(#g)" />
      {[46, 82, 120, 160, 202].map(r => <Circle key={r} cx="300" cy="22" r={r} fill="none" stroke={light ? '#000' : '#fff'} strokeOpacity={light ? .05 : .07} strokeWidth={1.2} />)}
    </Svg>
    {live && <Sheen light={light} />}
    <View style={[StyleSheet.absoluteFill, {borderRadius: 24, borderWidth: 1, borderColor: light ? '#ffffff99' : '#ffffff1c'}]} pointerEvents="none" />
    <View style={[s.row, ar && {flexDirection: 'row-reverse'}]}>
      {p.logo
        ? <Image source={{uri: p.logo}} style={[s.mono, {backgroundColor: '#fff'}]} resizeMode="contain" />
        : <View style={[s.mono, {backgroundColor: light ? ink : '#ffffff'}]}><Text style={{fontFamily: F.xb, fontSize: 17, letterSpacing: -.5, color: light ? '#fff' : c2}}>{initials(p.name)}</Text></View>}
      {!!org && <Text numberOfLines={1} style={{flex: 1, textAlign: ar ? 'left' : 'right', fontFamily: F.b, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: sub}}>{org}</Text>}
    </View>
    <View style={{marginTop: 'auto'}}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{fontFamily: F.xb, fontSize: 27, letterSpacing: -1, color: ink, textAlign: ar ? 'right' : 'left'}}>{name || 'Your name'}</Text>
      {!ar && !!p.na && <Text numberOfLines={1} style={{fontFamily: F.sb, fontSize: 14, color: sub, marginTop: 1}}>{p.na}</Text>}
      <Row2 ar={ar}>
        <View style={{height: 3, width: 26, borderRadius: 2, backgroundColor: accent}} />
        <Text numberOfLines={1} style={{flex: 1, fontFamily: F.sb, fontSize: 14, color: sub, textAlign: ar ? 'right' : 'left'}}>{title || (org ? ' ' : 'Job title · Company')}</Text>
      </Row2>
      {rows.length > 0 && <View style={{marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: line, gap: 5, paddingRight: 30}}>
        {rows.map(([k, v]) => <Row2 key={k} ar={false}><Ico k={k} color={light ? '#2a302d' : '#f1f4f9'} /><Text numberOfLines={1} style={{flex: 1, fontFamily: F.m, fontSize: 12.5, color: light ? '#2a302d' : '#f1f4f9'}}>{v}</Text></Row2>)}
      </View>}
    </View>
    {/* Tappio tap dot */}
    <View style={s.dot} pointerEvents="none">
      <View style={[s.dotRing, {borderColor: accent}]} /><View style={[s.dotCore, {backgroundColor: accent}]} />
    </View>
  </LinearGradient>;
}
const Row2 = ({ children, ar }: { children: React.ReactNode; ar: boolean }) => <View style={{flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, marginTop: 6}}>{children}</View>;

export function QrFace({ p }: { p: Card }){
  const [, , c1, , , , brand] = themeOf(p);
  const accent = (p.t || 'titanium') === 'titanium' ? OR : brand;
  const link = hasProfile(p) ? cardLink(p) : '';
  return <View style={[s.card, s.qrFace]}>
    <LinearGradient colors={[c1 + '33', '#ffffff00']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill} />
    {link ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
      <View style={s.qrBox}><QRCode value={link} size={132} ecl="H" color="#111" logo={require('../../assets/qr-logo.png')} logoSize={30} logoBorderRadius={8} logoBackgroundColor="#fff" logoMargin={2} /></View>
      <View style={{flex: 1}}>
        <Text style={{fontFamily: F.xb, fontSize: 18, letterSpacing: -.5, color: '#111'}} numberOfLines={2}>{p.name}</Text>
        {!!p.title && <Text style={{fontFamily: F.m, fontSize: 12.5, color: '#555', marginTop: 2}} numberOfLines={2}>{p.title}</Text>}
        <View style={{height: 3, width: 26, borderRadius: 2, backgroundColor: accent, marginVertical: 10}} />
        <Text style={{fontFamily: F.sb, fontSize: 12, color: '#333'}}>Scan to save my contact</Text>
        <Text style={{fontFamily: F.r, fontSize: 11, color: '#777', marginTop: 2}}>No app needed</Text>
      </View>
    </View> : <Text style={{fontFamily: F.sb, color: '#555', textAlign: 'center'}}>Add your name to get a QR code</Text>}
  </View>;
}

// Hero card: drag to tilt, tap to flip between the face and the QR.
export function FlipCard({ p, onFlip, flipSignal = 0 }: { p: Card; onFlip?: (back: boolean) => void; flipSignal?: number }){
  const flip = useRef(new Animated.Value(0)).current, rx = useRef(new Animated.Value(0)).current, ry = useRef(new Animated.Value(0)).current;
  const back = useRef(false), [w, setW] = useState(340);
  const flipRef = useRef(() => {});
  flipRef.current = () => { tap('medium'); back.current = !back.current; onFlip?.(back.current); Animated.spring(flip, {toValue: back.current ? 1 : 0, useNativeDriver: true, friction: 8, tension: 40}).start(); };
  useEffect(() => { if(flipSignal) flipRef.current(); }, [flipSignal]);
  const look = useRef({x: ry, y: rx.interpolate({inputRange: [-1, 1], outputRange: [1, -1]})}).current;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
    onPanResponderMove: (_, g) => { rx.setValue(Math.max(-1, Math.min(1, -g.dy / 140))); ry.setValue(Math.max(-1, Math.min(1, g.dx / 160))); },
    onPanResponderRelease: (_, g) => {
      Animated.parallel([Animated.spring(rx, {toValue: 0, useNativeDriver: true, friction: 5}), Animated.spring(ry, {toValue: 0, useNativeDriver: true, friction: 5})]).start();
      if(Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) flipRef.current();
    },
    onPanResponderTerminationRequest: () => true,
  })).current;
  const tilt = [{perspective: 1100}, {rotateX: rx.interpolate({inputRange: [-1, 1], outputRange: ['-12deg', '12deg']})}, {rotateY: ry.interpolate({inputRange: [-1, 1], outputRange: ['-14deg', '14deg']})}];
  const side = (o: number) => ({transform: [...tilt, {rotateY: flip.interpolate({inputRange: [0, 1], outputRange: [o + 'deg', o + 180 + 'deg']})}], backfaceVisibility: 'hidden' as const});
  const glowC = themeOf(p)[3];
  return <View onLayout={e => setW(e.nativeEvent.layout.width)} {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel="Card. Tap to flip between your card and QR code">
    <Animated.View pointerEvents="none" style={[s.glow, {width: w * .8, left: w * .1, opacity: .55, transform: [{translateX: ry.interpolate({inputRange: [-1, 1], outputRange: [16, -16]})}]}]}>
      <LinearGradient colors={[glowC + '00', glowC, glowC + '00']} start={{x: 0, y: .5}} end={{x: 1, y: .5}} style={{flex: 1, borderRadius: 40}} />
    </Animated.View>
    <Animated.View style={side(0)}><CardFace p={p} live look={look} /></Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, side(180)]}><QrFace p={p} /></Animated.View>
  </View>;
}

const s = StyleSheet.create({
  card: {aspectRatio: 1.6, borderRadius: 24, padding: 20, overflow: 'hidden', elevation: 10, shadowColor: '#000', shadowOpacity: .22, shadowRadius: 22, shadowOffset: {width: 0, height: 14}},
  compact: {borderRadius: 14, padding: 10, elevation: 2},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  mono: {width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  monoS: {width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  dot: {position: 'absolute', right: 18, bottom: 18, width: 22, height: 22, alignItems: 'center', justifyContent: 'center'},
  dotRing: {position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, opacity: .45},
  dotCore: {width: 10, height: 10, borderRadius: 5},
  qrFace: {backgroundColor: '#fff', justifyContent: 'center'},
  qrBox: {padding: 8, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#0000000f'},
  glow: {position: 'absolute', bottom: -18, height: 40, borderRadius: 40},
});
