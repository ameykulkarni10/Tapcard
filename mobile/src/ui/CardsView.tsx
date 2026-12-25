// Everyone you've met, as cards: a wallet stack, a canvas you can drag cards around on, or a grid.
import React, { useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import { Contact, leadCard } from '../lib/core';
import { useApp } from '../lib/store';
import { CardFace } from './CardView';
import { tap } from './kit';
import { F, useColors } from './theme';

type Mode = 'stack' | 'canvas' | 'grid';
const open = (c: Contact) => { tap(); router.navigate({pathname: '/lead/[id]', params: {id: c.id}}); };

export function CardsView(){
  const c = useColors();
  const contacts = useApp(s => s.contacts);
  const [mode, setMode] = useState<Mode>('stack'), [q, setQ] = useState('');
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return t ? contacts.filter(k => [k.name, k.org, k.title, k.event].some(v => (v || '').toLowerCase().includes(t))) : contacts; }, [contacts, q]);
  const icons: Record<Mode, React.ReactNode> = {
    stack: <Path d="M4 7h16M4 12h16M4 17h16" />,
    canvas: <Path d="M5 9l7-5 7 5-7 5zM5 15l7 5 7-5" />,
    grid: <><Rect x={4} y={4} width={7} height={7} rx={1.5} /><Rect x={13} y={4} width={7} height={7} rx={1.5} /><Rect x={4} y={13} width={7} height={7} rx={1.5} /><Rect x={13} y={13} width={7} height={7} rx={1.5} /></>,
  };
  if(!contacts.length) return <View style={{alignItems: 'center', paddingVertical: 40}}>
    <Text style={{fontFamily: F.xb, fontSize: 20, color: c.ink}}>No cards yet</Text>
    <Text style={{fontFamily: F.r, fontSize: 15, color: c.mute, textAlign: 'center', marginTop: 6, maxWidth: 280}}>Scan someone's QR code or badge and their card lands here.</Text>
  </View>;
  return <View>
    <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 14}}>
      <TextInput value={q} onChangeText={setQ} placeholder={`Search ${contacts.length} cards`} placeholderTextColor={c.mute} style={[s.search, {backgroundColor: c.surf, borderColor: c.line, color: c.ink}]} />
      <View style={[s.modes, {backgroundColor: c.surf, borderColor: c.line}]}>
        {(Object.keys(icons) as Mode[]).map(m => <Pressable key={m} accessibilityLabel={m + ' view'} onPress={() => { tap(); setMode(m); }} style={[s.mode, mode === m && {backgroundColor: c.dark}]}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={mode === m ? '#fff' : c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{icons[m]}</Svg>
        </Pressable>)}
      </View>
    </View>
    {mode === 'stack' && <Stack list={list} />}
    {mode === 'grid' && <View style={s.grid}>{list.map(k => <Pressable key={k.id} onPress={() => open(k)} style={({ pressed }) => ({width: '48.5%', transform: [{scale: pressed ? .95 : 1}]})}><CardFace p={leadCard(k)} compact /><Text numberOfLines={1} style={{fontFamily: F.sb, fontSize: 12, color: c.ink, marginTop: 5}}>{k.name}</Text></Pressable>)}</View>}
    {mode === 'canvas' && <Canvas list={list.slice(0, 24)} total={list.length} />}
  </View>;
}

// Wallet stack: cards overlap, showing their top edge. Tap one to lift it, tap again to open.
function Stack({ list }: { list: Contact[] }){
  const [lifted, setLifted] = useState<string | null>(null);
  const PEEK = 62;
  return <View style={{paddingBottom: 200}}>
    {list.map((k, i) => {
      const up = lifted === k.id;
      return <Pressable key={k.id} onPress={() => { if(up) open(k); else { tap(); setLifted(k.id); } }}
        style={{marginTop: i === 0 ? 0 : up ? 0 : -1, height: up || i === list.length - 1 ? undefined : PEEK, zIndex: i, transform: [{translateY: up ? -6 : 0}]}}>
        <View style={up ? {marginBottom: 10} : undefined}><CardFace p={leadCard(k)} /></View>
      </Pressable>;
    })}
  </View>;
}

// Drag-to-explore canvas: cards scattered at angles; drag any card around, tap to open.
function Canvas({ list, total }: { list: Contact[]; total: number }){
  const c = useColors();
  const W = Dimensions.get('window').width - 36, H = Math.max(560, 200 + list.length * 58);
  const [top, setTop] = useState<string | null>(null);
  return <View style={{height: H}}>
    {list.map((k, i) => {
      let h = 2166136261; for(const ch of k.id + i){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 13; h = Math.imul(h, 2654435761) >>> 0;
      const cw = W * .66, x = -8 + (h % 1000) / 1000 * (W - cw + 16), y = 56 + i * 54 + ((h >> 10) % 26), rot = ((h >> 4) % 30) - 15;
      return <DragCard key={k.id} k={k} x={x} y={y} rot={rot} w={cw} z={top === k.id ? 999 : i} onGrab={() => setTop(k.id)} />;
    })}
    <View pointerEvents="none" style={[s.pill, {backgroundColor: c.surf, borderColor: c.line}]}><Text style={{fontFamily: F.sb, fontSize: 13, color: c.ink}}>Drag to explore · {total}</Text></View>
  </View>;
}
function DragCard({ k, x, y, rot, w, z, onGrab }: { k: Contact; x: number; y: number; rot: number; w: number; z: number; onGrab: () => void }){
  const pos = useRef(new Animated.ValueXY({x, y})).current, sc = useRef(new Animated.Value(1)).current, r = useRef(new Animated.Value(rot)).current;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { onGrab(); tap(); pos.extractOffset(); Animated.parallel([Animated.spring(sc, {toValue: 1.06, useNativeDriver: false}), Animated.spring(r, {toValue: 0, useNativeDriver: false})]).start(); },
    onPanResponderMove: Animated.event([null, {dx: pos.x, dy: pos.y}], {useNativeDriver: false}),
    onPanResponderRelease: (_, g) => {
      pos.flattenOffset();
      Animated.parallel([Animated.spring(sc, {toValue: 1, useNativeDriver: false}), Animated.spring(r, {toValue: rot * .5, useNativeDriver: false})]).start();
      if(Math.abs(g.dx) < 5 && Math.abs(g.dy) < 5) open(k);
    },
  })).current;
  return <Animated.View {...pan.panHandlers} style={{position: 'absolute', width: w, zIndex: z, elevation: z > 900 ? 30 : 4, transform: [{translateX: pos.x}, {translateY: pos.y}, {rotate: r.interpolate({inputRange: [-30, 30], outputRange: ['-30deg', '30deg']})}, {scale: sc}]}}>
    <CardFace p={leadCard(k)} />
  </Animated.View>;
}

const s = StyleSheet.create({
  search: {flex: 1, minWidth: 0, width: 10, height: 46, borderWidth: 1, borderRadius: 23, paddingHorizontal: 16, fontSize: 15, fontFamily: F.r},
  modes: {flexDirection: 'row', borderWidth: 1, borderRadius: 23, padding: 3},
  mode: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14, paddingBottom: 40},
  pill: {position: 'absolute', alignSelf: 'center', top: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8},
});
