// Playful card faces: flat colour, big display type and an illustration.
// The smiley blobs on "Sunny" look where you tilt the card, and blink now and then.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Card, Fun } from '../lib/core';
import { F } from './theme';

export const DISPLAY = { sans: 'ArchivoBlack_400Regular', serif: 'DMSerifDisplay_400Regular' };
export type Look = { x: Animated.Value | Animated.AnimatedInterpolation<number>; y: Animated.Value | Animated.AnimatedInterpolation<number> };

const star = (cx: number, cy: number, r1: number, r2: number, n: number) => { let d = ''; for(let i = 0; i < n * 2; i++){ const r = i % 2 ? r2 : r1, a = Math.PI * i / n - Math.PI / 2; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); } return d + 'Z'; };

function Deco({ f, letter }: { f: Fun; letter: string }){
  switch(f.deco){
    case 'blobs': return <G>
      <Path d={star(34, 150, 24, 14, 9)} fill="#9be15d" />
      <Path d="M150 200 C150 140 250 140 250 200 Z" fill="#3a6ff7" />
      <Circle cx="282" cy="168" r="62" fill="#ff6a2b" />
    </G>;
    case 'flower': return <G>
      {Array.from({length: 16}).map((_, i) => <Rect key={i} x={i * 20} y={0} width={10} height={10} fill={i % 2 ? '#f5e6d3' : 'transparent'} />)}
      {Array.from({length: 16}).map((_, i) => <Rect key={'b' + i} x={i * 20 + 10} y={10} width={10} height={10} fill={i % 2 ? '#f5e6d3' : 'transparent'} />)}
      <G transform="translate(262 128)">{[0, 72, 144, 216, 288].map(a => <Circle key={a} cx={Math.cos(a * Math.PI / 180) * 22} cy={Math.sin(a * Math.PI / 180) * 22} r={18} fill="#fff6ec" />)}<Circle r={13} fill="#f5b930" /></G>
    </G>;
    case 'waves': return <G>{[0, 1, 2, 3].map(i => <Path key={i} d={`M150 ${120 + i * 16} q 14 -12 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0`} stroke="#9be3b5" strokeWidth={4} fill="none" strokeLinecap="round" />)}</G>;
    case 'arcs': return <G>{[30, 52, 74, 96].map(r => <Path key={r} d={`M ${270 - r} 200 A ${r} ${r} 0 0 1 ${270 + r} 200`} stroke="#111" strokeWidth={9} fill="none" />)}</G>;
    case 'burst': return <G><Path d={star(272, 150, 56, 40, 14)} fill="#c9f24d" /></G>;
    case 'shapes': return <G><Circle cx="250" cy="150" r="34" fill="#5b3fe0" /><Path d="M260 200 C260 150 320 150 320 200 Z" fill="#2a1a6e" /><Rect x="196" y="160" width="26" height="40" rx="4" fill="#fff" opacity={.7} /></G>;
    case 'sun': return <G><Circle cx="270" cy="160" r="70" fill="#fff4dc" /><Circle cx="270" cy="160" r="40" fill="none" stroke="#f2a93b" strokeWidth={14} /></G>;
    case 'zigzag': return <G>{Array.from({length: 12}).map((_, i) => <Path key={i} d={`M${i * 28} 200 l14 -22 l14 22 Z`} fill={i % 2 ? '#b0124f' : '#5a0f35'} />)}</G>;
    case 'dots': return <G>{Array.from({length: 5}).map((_, r) => Array.from({length: 7}).map((_, c) => <Circle key={r + '-' + c} cx={170 + c * 22} cy={92 + r * 22} r={4} fill="#ffffff" opacity={.35 + (c / 14)} />))}</G>;
    case 'letter': return <G><Circle cx="44" cy="30" r="6" fill="#c9a45b" /></G>;
    default: return null;
  }
}

// A pair of eyes that follow `look` and blink
function Eyes({ left, top, gap, size, look, smile }: { left: string; top: string; gap: number; size: number; look?: Look; smile?: boolean }){
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const go = () => { t = setTimeout(() => Animated.sequence([Animated.timing(blink, {toValue: .1, duration: 70, useNativeDriver: true}), Animated.timing(blink, {toValue: 1, duration: 90, useNativeDriver: true})]).start(go), 2200 + Math.random() * 3200); };
    go(); return () => clearTimeout(t);
  }, []);
  const move = look ? [{translateX: (look.x as any).interpolate({inputRange: [-1, 1], outputRange: [-size * .28, size * .28]})}, {translateY: (look.y as any).interpolate({inputRange: [-1, 1], outputRange: [-size * .22, size * .22]})}] : [];
  return <View pointerEvents="none" style={{position: 'absolute', left: left as any, top: top as any, flexDirection: 'row', gap, alignItems: 'center'}}>
    {[0, 1].map(i => <Animated.View key={i} style={{width: size, height: size * 1.25, borderRadius: size, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{scaleY: blink}]}}>
      <Animated.View style={{width: size * .55, height: size * .55, borderRadius: size, backgroundColor: '#141414', transform: move}} />
    </Animated.View>)}
    {smile && <View style={{position: 'absolute', top: size * 1.5, left: gap * .2, width: size * 2 + gap * .6, height: size * .9, borderBottomWidth: 3, borderColor: '#141414', borderRadius: size * 2}} />}
  </View>;
}

export function FunFace({ p, f, look, small }: { p: Partial<Card>; f: Fun; look?: Look; small?: boolean }){
  const headline = p.org || p.name || 'Your name';
  const k = small ? .5 : 1;
  const long = headline.length > 16;
  return <View style={[st.card, {backgroundColor: f.bg}, small && st.small]}>
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><Deco f={f} letter={(headline[0] || 'T').toUpperCase()} /></Svg>
    {f.deco === 'letter' && <Text style={{position: 'absolute', right: small ? 8 : 18, bottom: small ? -14 : -34, fontFamily: DISPLAY.serif, fontSize: 170 * k, color: '#c9a45b', opacity: .9}}>{(headline[0] || 'T').toUpperCase()}</Text>}
    {f.deco === 'blobs' && !small && <>
      <Eyes left="54%" top="72%" gap={10} size={11} look={look} />
      <Eyes left="81%" top="57%" gap={10} size={11} look={look} smile />
    </>}
    {f.deco === 'blobs' && small && <><Eyes left="56%" top="76%" gap={4} size={5} /><Eyes left="82%" top="62%" gap={4} size={5} /></>}
    <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10}}>
      <Text numberOfLines={2} style={{flex: 1, fontFamily: f.font === 'serif' ? DISPLAY.serif : DISPLAY.sans, fontSize: (long ? 24 : 31) * k, lineHeight: (long ? 25 : 31) * k, letterSpacing: f.font === 'sans' ? -1 * k : -.4 * k, color: f.ink, marginTop: f.deco === 'flower' ? 14 * k : 0}}>{headline}</Text>
      {!small && !!p.org && <View style={{alignItems: 'flex-end', maxWidth: '42%', marginTop: f.deco === 'flower' ? 16 : 2}}>
        <Text numberOfLines={1} style={{fontFamily: F.b, fontSize: 12, color: f.ink}}>{p.name}</Text>
        {!!p.title && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11, color: f.sub}}>{p.title}</Text>}
        {!!p.tel && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 10.5, color: f.sub, marginTop: 2, letterSpacing: .5}}>{p.tel}</Text>}
      </View>}
    </View>
    {!small && <View style={{marginTop: 'auto', maxWidth: f.deco === 'blobs' ? '46%' : '52%'}}>
      {!p.org && !!p.title && <Text numberOfLines={1} style={{fontFamily: F.b, fontSize: 13, color: f.ink}}>{p.title}</Text>}
      {!!p.email && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11.5, color: f.sub}}>{p.email}</Text>}
      {!p.org && !!p.tel && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11.5, color: f.sub}}>{p.tel}</Text>}
    </View>}
  </View>;
}

const st = StyleSheet.create({
  card: {aspectRatio: 1.6, borderRadius: 22, padding: 18, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOpacity: .18, shadowRadius: 16, shadowOffset: {width: 0, height: 10}},
  small: {borderRadius: 12, padding: 9, elevation: 2},
});
