// LiveCard: draws any of the card designs as layered, animated art.
// Layers: background art (moves a little with tilt) · text (moves the other way) · glare + holographic foil.
// One looping clock per card drives every animation, so a card costs one animation loop.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Card, Fun, funOf, initials } from '../../lib/core';
import { F } from '../theme';

export const DISPLAY = { sans: 'ArchivoBlack_400Regular', serif: 'DMSerifDisplay_400Regular', inter: 'Inter_800ExtraBold' };
type AV = Animated.Value | Animated.AnimatedInterpolation<number>;
export type Tilt = { x: AV; y: AV };
const ZERO = new Animated.Value(0);
const STILL: Tilt = { x: ZERO, y: ZERO };

// ---------- helpers ----------
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const starPath = (cx: number, cy: number, r1: number, r2: number, n: number) => { let d = ''; for(let i = 0; i < n * 2; i++){ const r = i % 2 ? r2 : r1, a = Math.PI * i / n - Math.PI / 2; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); } return d + 'Z'; };
const loopVals = (t: Animated.Value, vals: number[]) => t.interpolate({inputRange: vals.map((_, i) => i / (vals.length - 1)), outputRange: vals});
const wave = (t: Animated.Value, amp: number, phase = 0, cycles = 1) => { const n = 8 * cycles, v: number[] = []; for(let i = 0; i <= n; i++) v.push(Math.sin(i / n * Math.PI * 2 * cycles + phase) * amp); return loopVals(t, v); };
const spin = (t: Animated.Value, turns = 1) => t.interpolate({inputRange: [0, 1], outputRange: ['0deg', 360 * turns + 'deg']});

// A positioned layer in card units (card = 320 × 200)
function L({ u, x, y, w, h, style, children }: { u: number; x: number; y: number; w: number; h: number; style?: any; children?: React.ReactNode }){
  return <Animated.View pointerEvents="none" style={[{position: 'absolute', left: x * u, top: y * u, width: w * u, height: h * u}, style]}>{children}</Animated.View>;
}
const S = ({ w, h, children }: { w: number; h: number; children: React.ReactNode }) => <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`}>{children}</Svg>;

// Eyes that follow the tilt and blink
function Eyes({ u, x, y, gap = 10, size = 11, look, smile, live }: { u: number; x: number; y: number; gap?: number; size?: number; look: Tilt; smile?: boolean; live?: boolean }){
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if(!live) return;
    let t: ReturnType<typeof setTimeout>, on = true;
    const go = () => { t = setTimeout(() => on && Animated.sequence([Animated.timing(blink, {toValue: .1, duration: 70, useNativeDriver: true}), Animated.timing(blink, {toValue: 1, duration: 90, useNativeDriver: true})]).start(go), 2000 + Math.random() * 3500); };
    go(); return () => { on = false; clearTimeout(t); };
  }, [live]);
  const s = size * u, g = gap * u;
  const move = [{translateX: (look.x as any).interpolate({inputRange: [-1, 1], outputRange: [-s * .28, s * .28]})}, {translateY: (look.y as any).interpolate({inputRange: [-1, 1], outputRange: [-s * .22, s * .22]})}];
  return <View pointerEvents="none" style={{position: 'absolute', left: x * u, top: y * u, flexDirection: 'row', gap: g}}>
    {[0, 1].map(i => <Animated.View key={i} style={{width: s, height: s * 1.25, borderRadius: s, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{scaleY: blink}]}}>
      <Animated.View style={{width: s * .55, height: s * .55, borderRadius: s, backgroundColor: '#141414', transform: move}} />
    </Animated.View>)}
    {smile && <View style={{position: 'absolute', top: s * 1.55, left: g * .1, width: s * 2 + g * .8, height: s * .9, borderBottomWidth: Math.max(2, 2.6 * u), borderColor: '#141414', borderRadius: s * 2}} />}
  </View>;
}

// ---------- the art for each motif ----------
function Art({ f, u, t, look, live, jump, letter }: { f: Fun; u: number; t: Animated.Value; look: Tilt; live: boolean; jump: AV; letter: string }){
  const hop = (k = 1) => (jump as any).interpolate({inputRange: [0, 1], outputRange: [0, -22 * u * k]});
  const R = useMemo(() => rnd(f.id.split('').reduce((a, c) => a + c.charCodeAt(0), 7) * 97), [f.id]);
  switch(f.motif){
    case 'blobs': return <>
      <L u={u} x={8} y={118} w={56} h={56} style={{transform: [{rotate: spin(t, 1)}]}}><S w={56} h={56}><Path d={starPath(28, 28, 26, 15, 9)} fill={f.a3} /></S></L>
      <L u={u} x={142} y={136} w={116} h={70} style={{transform: [{translateY: Animated.add(wave(t, 3 * u, 0, 2), hop(.8))}]}}><S w={116} h={70}><Path d="M0 70 C0 6 116 6 116 70 Z" fill={f.a2} /></S>
        <Eyes u={u} x={44} y={20} look={look} live={live} /></L>
      <L u={u} x={218} y={100} w={128} h={128} style={{transform: [{translateY: Animated.add(wave(t, 3 * u, 2, 2), hop(1))}]}}><S w={128} h={128}><Circle cx={64} cy={64} r={64} fill={f.accent} /></S>
        <Eyes u={u} x={40} y={30} look={look} smile live={live} /></L>
    </>;
    case 'gummy': return <>{[[262, 150, 50, f.accent, 0], [200, 168, 34, f.a3, 1.5], [168, 120, 20, f.a2, 3], [306, 96, 22, f.a2, 4.5]].map(([x, y, r, col, ph], i) =>
      <L key={i} u={u} x={(x as number) - (r as number)} y={(y as number) - (r as number)} w={(r as number) * 2} h={(r as number) * 2}
        style={{transform: [{translateY: Animated.add(wave(t, 6 * u, ph as number, 2), hop(1))}, {scaleY: wave(t, .05, (ph as number) + 1.5, 2).interpolate({inputRange: [-1, 1], outputRange: [0, 2]})}]}}>
        <S w={100} h={100}><Defs><RadialGradient id={'gm' + i} cx=".35" cy=".3" r=".75"><Stop offset="0" stopColor="#ffffff" stopOpacity={.85} /><Stop offset=".35" stopColor={col as string} stopOpacity={1} /><Stop offset="1" stopColor={col as string} stopOpacity={1} /></RadialGradient></Defs>
          <Circle cx={50} cy={50} r={50} fill={`url(#gm${i})`} /><Circle cx={36} cy={30} r={10} fill="#fff" opacity={.7} /></S>
      </L>)}</>;
    case 'burst': return <>
      <L u={u} x={196} y={70} w={150} h={150} style={{transform: [{rotate: spin(t, 1)}, {scale: (jump as any).interpolate({inputRange: [0, 1], outputRange: [1, 1.15]})}]}}><S w={150} h={150}><Path d={starPath(75, 75, 72, 52, 16)} fill={f.accent} /></S></L>
      <L u={u} x={236} y={110} w={70} h={70} style={{transform: [{rotate: spin(t, -2)}]}}><S w={70} h={70}><Path d={starPath(35, 35, 34, 22, 8)} fill="none" stroke={f.a2} strokeWidth={3} /></S></L>
    </>;
    case 'zigzag': return <>
      <L u={u} x={0} y={170} w={640} h={30} style={{transform: [{translateX: t.interpolate({inputRange: [0, 1], outputRange: [0, -56 * 4 * u]})}]}}>
        <S w={640} h={30}>{Array.from({length: 23}).map((_, i) => <Path key={i} d={`M${i * 28} 30 l14 -26 l14 26 Z`} fill={i % 2 ? f.accent : f.a2} />)}</S></L>
      {f.id === 'memphis' && <>
        <L u={u} x={190} y={76} w={110} h={40} style={{transform: [{translateY: wave(t, 4 * u, 0, 2)}]}}><S w={110} h={40}><Path d="M4 20 q 12 -16 24 0 t 24 0 t 24 0 t 24 0" stroke={f.a2} strokeWidth={5} fill="none" strokeLinecap="round" /></S></L>
        <L u={u} x={256} y={112} w={44} h={44} style={{transform: [{rotate: spin(t, 1)}]}}><S w={50} h={50}><Path d="M25 2 L48 46 L2 46 Z" fill={f.a3} /></S></L>
        <L u={u} x={210} y={122} w={30} h={30} style={{transform: [{translateY: wave(t, 5 * u, 2, 2)}]}}><S w={30} h={30}><Circle cx={15} cy={15} r={13} fill={f.accent} /></S></L>
      </>}
    </>;
    case 'shapes': return <>
      <L u={u} x={214} y={110} w={72} h={72} style={{transform: [{translateY: Animated.add(wave(t, 6 * u, 0, 2), hop(1))}]}}><S w={72} h={72}><Circle cx={36} cy={36} r={36} fill={f.accent} /></S></L>
      <L u={u} x={258} y={146} w={70} h={56} style={{transform: [{translateY: wave(t, 4 * u, 2, 2)}]}}><S w={70} h={56}><Path d="M0 56 C0 0 70 0 70 56 Z" fill={f.a2} /></S></L>
      <L u={u} x={188} y={150} w={28} h={52} style={{transform: [{rotate: wave(t, 1, 1, 1).interpolate({inputRange: [-1, 1], outputRange: ['-12deg', '12deg']})}]}}><S w={28} h={52}><Rect width={28} height={52} rx={14} fill={f.a3} opacity={.8} /></S></L>
    </>;
    case 'orbs': case 'glass': return <>
      {[[230, 30, 150, f.accent, 0], [90, 170, 170, f.a2, 2], [300, 190, 130, f.a3, 4]].map(([x, y, r, col, ph], i) =>
        <L key={i} u={u} x={(x as number) - (r as number)} y={(y as number) - (r as number)} w={(r as number) * 2} h={(r as number) * 2}
          style={{transform: [{translateX: wave(t, 18 * u, ph as number, 1)}, {translateY: wave(t, 14 * u, (ph as number) + 1.6, 1)}]}}>
          <S w={100} h={100}><Defs><RadialGradient id={'ob' + f.id + i} cx=".5" cy=".5" r=".5"><Stop offset="0" stopColor={col as string} stopOpacity={f.motif === 'glass' ? .95 : .85} /><Stop offset="1" stopColor={col as string} stopOpacity={0} /></RadialGradient></Defs><Circle cx={50} cy={50} r={50} fill={`url(#ob${f.id}${i})`} /></S>
        </L>)}
      {f.motif === 'glass' && <View pointerEvents="none" style={{position: 'absolute', left: 12 * u, right: 12 * u, bottom: 12 * u, height: 96 * u, borderRadius: 16 * u, backgroundColor: '#ffffff26', borderWidth: 1, borderColor: '#ffffff55'}} />}
    </>;
    case 'metal': return <>
      <LinearGradient colors={[f.a3, f.bg, f.a2, f.a3, f.a2]} locations={[0, .25, .5, .7, 1]} start={{x: 0, y: 0}} end={{x: 1, y: .6}} style={StyleSheet.absoluteFill} />
      <L u={u} x={0} y={0} w={320} h={200}><S w={320} h={200}>{Array.from({length: 66}).map((_, i) => <Line key={i} x1={0} x2={320} y1={i * 3} y2={i * 3 + (R() - .5) * 2} stroke={i % 2 ? '#ffffff' : '#000000'} strokeOpacity={.05} strokeWidth={1} />)}</S></L>
    </>;
    case 'deco': return <>
      <L u={u} x={0} y={0} w={320} h={200}><S w={320} h={200}>
        <Rect x={8} y={8} width={304} height={184} rx={12} fill="none" stroke={f.accent} strokeWidth={1.2} opacity={.8} />
        <Rect x={13} y={13} width={294} height={174} rx={9} fill="none" stroke={f.accent} strokeWidth={.6} opacity={.5} />
        {Array.from({length: 13}).map((_, i) => { const a = Math.PI + (i / 12) * Math.PI; return <Line key={i} x1={260} y1={200} x2={260 + Math.cos(a) * 120} y2={200 + Math.sin(a) * 120} stroke={f.accent} strokeWidth={.8} opacity={.55} />; })}
        {[40, 70, 100].map(r => <Path key={r} d={`M ${260 - r} 200 A ${r} ${r} 0 0 1 ${260 + r} 200`} stroke={f.accent} strokeWidth={1} fill="none" opacity={.7} />)}
      </S></L>
      <L u={u} x={240} y={150} w={40} h={40} style={{transform: [{rotate: spin(t, .5)}]}}><S w={40} h={40}><Path d={starPath(20, 20, 18, 4, 4)} fill={f.accent} /></S></L>
    </>;
    case 'letter': { const rows = 6, cols = 7; return <L u={u} x={-40} y={-60} w={420} h={340} style={{transform: [{translateX: t.interpolate({inputRange: [0, 1], outputRange: [0, -60 * u]})}, {translateY: t.interpolate({inputRange: [0, 1], outputRange: [0, 60 * u]})}]}}>
      {Array.from({length: rows}).map((_, r) => <Text key={r} style={{position: 'absolute', top: r * 60 * u, left: (r % 2) * 30 * u, fontFamily: f.font === 'serif' ? DISPLAY.serif : DISPLAY.sans, fontSize: 64 * u, color: f.a2, opacity: .1, letterSpacing: 4 * u}}>{Array.from({length: cols}).map(() => letter).join(' ')}</Text>)}
    </L>; }
    case 'stars': { const pts = Array.from({length: 36}).map(() => [R() * 320, R() * 200, .5 + R() * 1.6]); return <>
      {[0, 1, 2].map(g => <L key={g} u={u} x={0} y={0} w={320} h={200} style={{opacity: wave(t, .45, g * 2.1, 3).interpolate({inputRange: [-1, 1], outputRange: [-.4, 1.4]})}}>
        <S w={320} h={200}>{pts.filter((_, i) => i % 3 === g).map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill={f.a3} />)}</S></L>)}
      <L u={u} x={252} y={66} w={46} h={46} style={{transform: [{translateY: wave(t, 3 * u, 0, 1)}]}}><S w={50} h={50}><Path d="M34 6 A22 22 0 1 0 44 40 A18 18 0 1 1 34 6 Z" fill={f.accent} /></S></L>
      <L u={u} x={0} y={0} w={320} h={200} style={{opacity: t.interpolate({inputRange: [0, .78, .8, .88, .9, 1], outputRange: [0, 0, 1, 1, 0, 0]}), transform: [{translateX: t.interpolate({inputRange: [0, .8, .9, 1], outputRange: [0, 0, 160 * u, 160 * u]})}, {translateY: t.interpolate({inputRange: [0, .8, .9, 1], outputRange: [0, 0, 60 * u, 60 * u]})}]}}>
        <S w={320} h={200}><Line x1={60} y1={30} x2={100} y2={45} stroke={f.a3} strokeWidth={1.5} strokeLinecap="round" /></S></L>
    </>; }
    case 'topo': return <L u={u} x={60} y={-60} w={320} h={320} style={{transform: [{rotate: spin(t, 1)}]}}><S w={320} h={320}>
      {Array.from({length: 9}).map((_, i) => { const r = 20 + i * 17, n = 14; let d = ''; for(let k = 0; k <= n; k++){ const a = k / n * Math.PI * 2, rr = r + Math.sin(a * 3 + i) * 6 + Math.cos(a * 2 + i * .7) * 5; d += (k ? 'L' : 'M') + (160 + Math.cos(a) * rr).toFixed(1) + ' ' + (160 + Math.sin(a) * rr).toFixed(1); } return <Path key={i} d={d + 'Z'} fill="none" stroke={f.a2} strokeOpacity={.28} strokeWidth={1.4} strokeLinejoin="round" />; })}
    </S></L>;
    case 'brutal': return <>
      <L u={u} x={0} y={0} w={320} h={200}><S w={320} h={200}>{Array.from({length: 9}).map((_, i) => <Line key={i} x1={i * 40} y1={0} x2={i * 40} y2={200} stroke="#000" strokeOpacity={.07} />)}{Array.from({length: 6}).map((_, i) => <Line key={'h' + i} x1={0} y1={i * 40} x2={320} y2={i * 40} stroke="#000" strokeOpacity={.07} />)}</S></L>
      <L u={u} x={232} y={112} w={78} h={78} style={{transform: [{rotate: spin(t, 1)}, {scale: (jump as any).interpolate({inputRange: [0, 1], outputRange: [1, 1.2]})}]}}><S w={78} h={78}><Path d={starPath(39, 39, 37, 28, 12)} fill={f.a2} stroke="#000" strokeWidth={2.5} /></S>
        <Text style={{position: 'absolute', width: '100%', top: 30 * u, textAlign: 'center', fontFamily: DISPLAY.sans, fontSize: 11 * u, color: '#000'}}>HELLO</Text></L>
    </>;
    case 'stripes': return <L u={u} x={0} y={0} w={360} h={200} style={{transform: [{translateX: wave(t, 10 * u, 0, 1)}]}}><S w={360} h={200}>
      {[f.accent, f.a2, f.a3, f.accent].map((col, i) => <Path key={i} d={`M ${150 + i * 26} 210 C ${180 + i * 26} 120, ${250 + i * 18} 80, 380 ${70 + i * 26}`} stroke={col} strokeWidth={20} fill="none" />)}
    </S></L>;
    case 'glitch': return <>
      <L u={u} x={0} y={0} w={320} h={200}><S w={320} h={200}>{Array.from({length: 50}).map((_, i) => <Line key={i} x1={0} x2={320} y1={i * 4} y2={i * 4} stroke={f.ink} strokeOpacity={.04} />)}</S></L>
      {[[30, 18, f.accent, 0], [120, 8, f.a2, 2], [70, 12, f.accent, 4]].map(([y, h, col, ph], i) => <L key={i} u={u} x={170} y={y as number} w={150} h={h as number}
        style={{opacity: t.interpolate({inputRange: [0, .1 + i * .3, .12 + i * .3, .2 + i * .3, .22 + i * .3, 1], outputRange: [0, 0, .7, .7, 0, 0]}), transform: [{translateX: wave(t, 20 * u, ph as number, 3)}]}}><View style={{flex: 1, backgroundColor: col as string}} /></L>)}
    </>;
    case 'checker': return <>
      <L u={u} x={176} y={66} w={144} h={134}><S w={144} h={134}>{Array.from({length: 7}).map((_, r) => Array.from({length: 7}).map((_, c) => (r + c) % 2 ? <Rect key={r + '-' + c} x={c * 22} y={r * 22} width={22} height={22} fill={f.accent} opacity={f.id === 'race' ? .9 : .55} /> : null))}</S></L>
      <L u={u} x={216} y={100} w={64} h={64} style={{transform: [{rotate: spin(t, 1)}, {translateY: hop(1)}]}}><S w={70} h={70}><Path d={starPath(35, 35, 34, 16, 5)} fill={f.a2} /></S></L>
    </>;
    case 'terrazzo': { const ch = Array.from({length: 34}).map(() => [R() * 320, R() * 200, 2 + R() * 7, R() * 360, [f.accent, f.a2, f.a3, f.ink][Math.floor(R() * 4)], R() > .5]); return <L u={u} x={0} y={0} w={320} h={200} style={{transform: [{translateY: wave(t, 2 * u, 0, 1)}]}}><S w={320} h={200}>
      {ch.map(([x, y, r, rot, col, tri], i) => tri ? <Path key={i} d={`M${x} ${(y as number) - (r as number)} l${r} ${(r as number) * 1.6} l${-(r as number) * 2} 0 Z`} fill={col as string} opacity={.5} transform={`rotate(${rot} ${x} ${y})`} /> : <Circle key={i} cx={x as number} cy={y as number} r={(r as number) * .6} fill={col as string} opacity={.5} />)}
    </S></L>; }
    case 'arcs': return <>
      <L u={u} x={150} y={70} w={240} h={130}><S w={240} h={130}>{[28, 50, 72, 94, 116].map((r, i) => <Path key={r} d={`M ${120 - r} 130 A ${r} ${r} 0 0 1 ${120 + r} 130`} stroke={[f.accent, f.a2, f.a3][i % 3]} strokeWidth={14} fill="none" />)}</S></L>
      <L u={u} x={124} y={150} w={24} h={24} style={{transform: [{translateY: wave(t, 6 * u, 0, 1)}]}}><S w={26} h={26}><Circle cx={13} cy={13} r={11} fill={f.a3} /></S></L>
    </>;
    case 'dots': return <>{Array.from({length: 7}).map((_, c) => <L key={c} u={u} x={176 + c * 20} y={70} w={20} h={120} style={{opacity: wave(t, .5, c * .7, 2).interpolate({inputRange: [-1, 1], outputRange: [.1, 1]}), transform: [{scale: wave(t, .5, c * .7, 2).interpolate({inputRange: [-1, 1], outputRange: [.7, 1.15]})}]}}>
      <S w={20} h={120}>{Array.from({length: 6}).map((_, r) => <Circle key={r} cx={10} cy={10 + r * 20} r={4.5} fill={f.accent} />)}</S></L>)}</>;
    case 'sun': return <>
      <L u={u} x={170} y={50} w={200} h={200} style={{transform: [{rotate: spin(t, 1)}]}}><S w={200} h={200}>{Array.from({length: 18}).map((_, i) => { const a = i / 18 * Math.PI * 2; return <Path key={i} d={`M ${100 + Math.cos(a) * 70} ${100 + Math.sin(a) * 70} L ${100 + Math.cos(a + .08) * 98} ${100 + Math.sin(a + .08) * 98} L ${100 + Math.cos(a - .08) * 98} ${100 + Math.sin(a - .08) * 98} Z`} fill={f.a3} />; })}</S></L>
      <L u={u} x={210} y={90} w={120} h={120} style={{transform: [{translateY: hop(.6)}]}}><S w={120} h={120}><Circle cx={60} cy={60} r={60} fill={f.accent} /><Circle cx={60} cy={60} r={34} fill="none" stroke={f.a2} strokeWidth={12} /></S></L>
    </>;
    case 'flower': return <>
      <L u={u} x={0} y={0} w={320} h={20}><S w={320} h={20}>{Array.from({length: 32}).map((_, i) => <Rect key={i} x={i * 10} y={(i % 2) * 10} width={10} height={10} fill={f.a2} />)}</S></L>
      {[[262, 132, 1, 1], [200, 172, .6, -1.5]].map(([x, y, k, sp], i) => <L key={i} u={u} x={(x as number) - 46 * (k as number)} y={(y as number) - 46 * (k as number)} w={92 * (k as number)} h={92 * (k as number)} style={{transform: [{rotate: spin(t, sp as number)}, {translateY: hop(1)}]}}>
        <S w={92} h={92}>{[0, 72, 144, 216, 288].map(a => <Circle key={a} cx={46 + Math.cos(a * Math.PI / 180) * 24} cy={46 + Math.sin(a * Math.PI / 180) * 24} r={20} fill={f.a3} />)}<Circle cx={46} cy={46} r={14} fill={f.accent} /></S></L>)}
    </>;
    case 'waves': return <L u={u} x={130} y={96} w={420} h={110} style={{transform: [{translateX: t.interpolate({inputRange: [0, 1], outputRange: [0, -56 * 3 * u]})}]}}><S w={420} h={110}>
      {[0, 1, 2, 3, 4].map(i => <Path key={i} d={`M0 ${14 + i * 18} ` + Array.from({length: 8}).map(() => 'q 14 -12 28 0 t 28 0').join(' ')} stroke={i % 2 ? f.a2 : f.accent} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={i % 2 ? .7 : 1} />)}
    </S></L>;
    case 'bauhaus': return <>
      <L u={u} x={204} y={72} w={56} h={56} style={{transform: [{rotate: spin(t, 1)}]}}><S w={60} h={60}><Path d="M0 60 A60 60 0 0 1 60 0 L60 60 Z" fill={f.accent} /></S></L>
      <L u={u} x={262} y={72} w={56} h={56} style={{transform: [{translateY: hop(1)}]}}><S w={56} h={56}><Circle cx={28} cy={28} r={26} fill={f.a2} /></S></L>
      <L u={u} x={204} y={132} w={56} h={56}><S w={60} h={60}><Rect width={60} height={60} fill={f.ink} /></S></L>
      <L u={u} x={262} y={134} w={56} h={56} style={{transform: [{rotate: wave(t, 1, 0, 1).interpolate({inputRange: [-1, 1], outputRange: ['-90deg', '90deg']})}]}}><S w={56} h={56}><Path d="M0 28 A28 28 0 0 1 56 28 Z" fill={f.a3} /></S></L>
    </>;
    default: return null;
  }
}

// Light band that sweeps across metal and foil cards
function Sheen({ t, w, strong }: { t: Animated.Value; w: number; strong?: boolean }){
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {transform: [{translateX: t.interpolate({inputRange: [0, .55, .8, 1], outputRange: [-w * 1.3, -w * 1.3, w * 1.3, w * 1.3]})}, {rotate: '18deg'}]}]}>
    <LinearGradient colors={['#ffffff00', strong ? '#ffffffaa' : '#ffffff40', '#ffffff00']} start={{x: 0, y: .5}} end={{x: 1, y: .5}} style={{position: 'absolute', top: -w, bottom: -w, left: '40%', width: w * .28}} />
  </Animated.View>;
}

const ICON: Record<string, string> = {
  tel: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
  email: 'M3 5h18v14H3zM3 7l9 6 9-6', url: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
};

// ---------- the card ----------
export function LiveCard({ p, live = false, tilt = STILL, jump = ZERO, compact, lang = 'en' }: { p: Partial<Card>; live?: boolean; tilt?: Tilt; jump?: AV; compact?: boolean; lang?: 'en' | 'ar' }){
  const f = funOf(p);
  const [w, setW] = useState(0);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if(!live) { t.setValue(0.3); return; }
    const l = Animated.loop(Animated.timing(t, {toValue: 1, duration: 20000, easing: Easing.linear, useNativeDriver: true}));
    l.start(); return () => l.stop();
  }, [live]);
  const u = (w || 320) / 320;
  const ar = lang === 'ar' && !!(p.na || p.ta || p.oa);
  const name = ar ? (p.na || p.name) : p.name, title = ar ? (p.ta || p.title) : p.title, org = ar ? (p.oa || p.org) : p.org;
  const head = f.layout === 'classic' ? '' : (org || name || 'Your name');
  const font = DISPLAY[f.font];
  const light = /^#(?:[c-f][0-9a-f]|[89ab][c-f])/i.test(f.bg) || ['sunny', 'citrus', 'byellow', 'glime'].includes(f.id);
  const px = (k: number) => (tilt.x as any).interpolate({inputRange: [-1, 1], outputRange: [-k * u, k * u]});
  const py = (k: number) => (tilt.y as any).interpolate({inputRange: [-1, 1], outputRange: [-k * u, k * u]});
  const rows = ([['tel', p.tel], ['email', p.email], ['url', p.na ? '' : p.url]] as const).filter(r => r[1]);
  const brutal = f.layout === 'brutal';
  const big = head.length > 18 ? 22 : head.length > 12 ? 27 : 32;

  return <View onLayout={e => setW(e.nativeEvent.layout.width)} style={[st.card, {backgroundColor: f.bg, borderRadius: (compact ? 12 : 22)}, brutal && {borderWidth: Math.max(2, 3 * u), borderColor: '#000'}, f.motif === 'glass' && {backgroundColor: f.bg}]}>
    {f.motif === 'glass' && <LinearGradient colors={[f.bg, f.a2]} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={StyleSheet.absoluteFill} />}
    {w > 0 && <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {transform: [{translateX: px(-6)}, {translateY: py(-5)}]}]}>
        <Art f={f} u={u} t={t} look={tilt} live={live} jump={jump} letter={(org || name || 'T').trim()[0]?.toUpperCase() || 'T'} />
      </Animated.View>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {padding: (compact ? 10 : 18) * u * (compact ? 1.6 : 1), transform: [{translateX: px(4)}, {translateY: py(3)}]}]}>
        {f.layout !== 'classic' ? <>
          <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 10 * u, marginTop: f.motif === 'flower' ? 14 * u : 0}}>
            <View style={{flex: 1}}>
              {f.motif === 'glitch' && !compact && <>
                <Animated.Text numberOfLines={2} style={[st.abs, {fontFamily: font, fontSize: big * u, lineHeight: big * 1.02 * u, color: f.accent, transform: [{translateX: wave(t, 2.5 * u, 0, 6)}]}]}>{head}</Animated.Text>
                <Animated.Text numberOfLines={2} style={[st.abs, {fontFamily: font, fontSize: big * u, lineHeight: big * 1.02 * u, color: f.a2, transform: [{translateX: wave(t, -2.5 * u, 1, 6)}]}]}>{head}</Animated.Text>
              </>}
              <Text numberOfLines={2} style={{fontFamily: font, fontSize: big * u, lineHeight: big * 1.02 * u, letterSpacing: f.font === 'serif' ? -.3 * u : -1 * u, color: f.ink}}>{head}</Text>
            </View>
            {!compact && !!org && <View style={{alignItems: 'flex-end', maxWidth: '42%'}}>
              <Text numberOfLines={1} style={{fontFamily: F.b, fontSize: 12 * u, color: f.ink}}>{name}</Text>
              {!!title && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11 * u, color: f.sub}}>{title}</Text>}
              {!!p.tel && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 10.5 * u, color: f.sub, marginTop: 2 * u, letterSpacing: .4 * u}}>{p.tel}</Text>}
            </View>}
          </View>
          {!compact && <View style={{marginTop: 'auto', maxWidth: '50%'}}>
            {!org && !!title && <Text numberOfLines={1} style={{fontFamily: F.b, fontSize: 13 * u, color: f.ink}}>{title}</Text>}
            {!!p.email && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11.5 * u, color: f.sub}}>{p.email}</Text>}
            {!org && !!p.tel && <Text numberOfLines={1} style={{fontFamily: F.m, fontSize: 11.5 * u, color: f.sub}}>{p.tel}</Text>}
          </View>}
        </> : <>
          <View style={{flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 12 * u}}>
            {p.logo ? <Image source={{uri: p.logo}} style={{width: 46 * u, height: 46 * u, borderRadius: 14 * u, backgroundColor: '#fff'}} resizeMode="contain" />
              : <View style={{width: 46 * u, height: 46 * u, borderRadius: 14 * u, backgroundColor: f.motif === 'glass' ? '#ffffff38' : light ? f.ink : '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: f.motif === 'deco' || f.motif === 'glass' ? 1 : 0, borderColor: f.motif === 'glass' ? '#ffffff88' : f.accent}}>
                <Text style={{fontFamily: f.font === 'serif' ? DISPLAY.serif : F.xb, fontSize: 17 * u, color: f.motif === 'glass' ? '#fff' : light ? '#fff' : f.bg}}>{initials(p.name)}</Text></View>}
            {!!org && !compact && <Text numberOfLines={1} style={{flex: 1, textAlign: ar ? 'left' : 'right', fontFamily: F.b, fontSize: 10.5 * u, letterSpacing: 1.6 * u, textTransform: 'uppercase', color: f.motif === 'deco' ? f.accent : f.sub}}>{org}</Text>}
          </View>
          <View style={{marginTop: 'auto', paddingHorizontal: f.motif === 'glass' ? 6 * u : 0}}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{fontFamily: f.font === 'serif' ? DISPLAY.serif : F.xb, fontSize: (compact ? 22 : 26) * u, letterSpacing: f.font === 'serif' ? 0 : -1 * u, color: f.ink, textAlign: ar ? 'right' : 'left'}}>{name || 'Your name'}</Text>
            {!compact && !ar && !!p.na && <Text numberOfLines={1} style={{fontFamily: F.sb, fontSize: 13 * u, color: f.sub}}>{p.na}</Text>}
            {!compact && <View style={{flexDirection: ar ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 * u, marginTop: 5 * u}}>
              <View style={{height: 3 * u, width: 24 * u, borderRadius: 2, backgroundColor: f.accent}} />
              <Text numberOfLines={1} style={{flex: 1, fontFamily: F.sb, fontSize: 13 * u, color: f.sub, textAlign: ar ? 'right' : 'left'}}>{title || ' '}</Text>
            </View>}
            {!compact && rows.length > 0 && <View style={{marginTop: 9 * u, paddingTop: 8 * u, borderTopWidth: 1, borderTopColor: light ? '#00000018' : '#ffffff22', gap: 4 * u}}>
              {rows.map(([k, v]) => <View key={k} style={{flexDirection: 'row', alignItems: 'center', gap: 7 * u}}>
                <Svg width={12 * u} height={12 * u} viewBox="0 0 24 24" fill="none" stroke={f.ink} strokeOpacity={.8} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d={ICON[k]} /></Svg>
                <Text numberOfLines={1} style={{flex: 1, fontFamily: F.m, fontSize: 11.5 * u, color: f.ink, opacity: .88}}>{v}</Text></View>)}
            </View>}
          </View>
        </>}
      </Animated.View>

      {live && (f.motif === 'metal' || f.foil) && <Sheen t={t} w={w} strong={f.motif === 'metal' && light} />}
      {live && f.foil && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {opacity: f.motif === 'deco' || f.id === 'gold' ? .22 : .3, transform: [{translateX: px(-120)}, {scale: 2.4}]}]}>
        <LinearGradient colors={f.motif === 'deco' || f.id === 'gold' ? ['#ffffff00', '#fff2c4', '#d4a64a', '#fff7dc', '#ffffff00'] : ['#ffffff00', '#ff8ad8', '#8ae0ff', '#b9ff8a', '#ffe48a', '#ffffff00']} start={{x: 0, y: 0}} end={{x: 1, y: .4}} style={StyleSheet.absoluteFill} />
      </Animated.View>}
      {live && <Animated.View pointerEvents="none" style={[st.glare, {width: w * 1.1, height: w * 1.1, left: -w * .05, top: -w * .55, opacity: light ? .35 : .18, transform: [{translateX: px(-90)}, {translateY: py(-60)}]}]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100"><Defs><RadialGradient id="gl" cx=".5" cy=".5" r=".5"><Stop offset="0" stopColor="#fff" stopOpacity={.9} /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></RadialGradient></Defs><Circle cx={50} cy={50} r={50} fill="url(#gl)" /></Svg>
      </Animated.View>}
      {!compact && f.layout !== 'brutal' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, {borderRadius: 22, borderWidth: 1, borderColor: light ? '#ffffff88' : '#ffffff1c'}]} />}
    </>}
  </View>;
}

const st = StyleSheet.create({
  card: {aspectRatio: 1.6, overflow: 'hidden'},
  abs: {position: 'absolute', left: 0, right: 0, top: 0, opacity: .85},
  glare: {position: 'absolute'},
});
