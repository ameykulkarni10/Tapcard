// The card stage on the home screen. Ways to play with your card:
//   tilt the phone → 3D parallax, foil and glare follow the light
//   drag a little → tilt with your finger      tap → flip to the QR code
//   swipe left/right → next card               flick up → card flies off and the share sheet opens
//   long-press → show mode (full screen, bright) double-tap → sparkle burst, characters jump
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { DeviceMotion } from 'expo-sensors';
import QRCode from 'react-native-qrcode-svg';
import { Card, cardLink, funOf, hasProfile } from '../../lib/core';
import { LiveCard } from './LiveCard';
import { tap } from '../kit';
import { F, OR } from '../theme';

// Phone tilt as two Animated values in -1..1, re-centred to however the phone is held
export function useMotionTilt(enabled = true){
  const x = useRef(new Animated.Value(0)).current, y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if(!enabled || Platform.OS === 'web') return;
    let base: {b: number; g: number} | null = null, sub: {remove: () => void} | null = null, sx = 0, sy = 0;
    DeviceMotion.isAvailableAsync().then(ok => {
      if(!ok) return;
      DeviceMotion.setUpdateInterval(33);
      sub = DeviceMotion.addListener(m => {
        const r = m.rotation; if(!r) return;
        if(!base) base = {b: r.beta, g: r.gamma};
        base.b += (r.beta - base.b) * .004; base.g += (r.gamma - base.g) * .004;   // slowly re-centre
        const tx = Math.max(-1, Math.min(1, (r.gamma - base.g) / .45)), ty = Math.max(-1, Math.min(1, (r.beta - base.b) / .45));
        sx += (tx - sx) * .25; sy += (ty - sy) * .25;
        x.setValue(sx); y.setValue(sy);
      });
    });
    return () => sub?.remove();
  }, [enabled]);
  return {x, y};
}

export function QrBack({ p }: { p: Card }){
  const f = funOf(p), link = hasProfile(p) ? cardLink(p) : '';
  return <View style={[st.face, {backgroundColor: '#fff', justifyContent: 'center', padding: 18}]}>
    <View style={[StyleSheet.absoluteFill, {borderRadius: 22, borderWidth: 6, borderColor: f.bg}]} />
    {link ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
      <View style={{padding: 6, backgroundColor: '#fff', borderRadius: 14}}><QRCode value={link} size={128} ecl="H" color="#111" logo={require('../../../assets/qr-logo.png')} logoSize={28} logoBorderRadius={8} logoBackgroundColor="#fff" logoMargin={2} /></View>
      <View style={{flex: 1}}>
        <Text style={{fontFamily: F.xb, fontSize: 18, letterSpacing: -.5, color: '#111'}} numberOfLines={2}>{p.name}</Text>
        {!!p.title && <Text style={{fontFamily: F.m, fontSize: 12.5, color: '#555', marginTop: 2}} numberOfLines={2}>{p.title}</Text>}
        <View style={{height: 4, width: 28, borderRadius: 2, backgroundColor: f.accent === '#ffffff' ? OR : f.accent, marginVertical: 10}} />
        <Text style={{fontFamily: F.sb, fontSize: 12, color: '#333'}}>Scan to save my contact</Text>
        <Text style={{fontFamily: F.r, fontSize: 11, color: '#777', marginTop: 2}}>No app needed</Text>
      </View>
    </View> : <Text style={{fontFamily: F.sb, color: '#555', textAlign: 'center'}}>Add your name to get a QR code</Text>}
  </View>;
}

// Sparkles that burst from the card on double-tap
function Burst({ fire, colors }: { fire: number; colors: string[] }){
  const a = useRef(new Animated.Value(0)).current;
  const parts = useRef(Array.from({length: 18}).map((_, i) => ({ang: i / 18 * Math.PI * 2 + Math.random() * .3, d: 80 + Math.random() * 90, s: 6 + Math.random() * 8}))).current;
  useEffect(() => { if(!fire) return; a.setValue(0); Animated.timing(a, {toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true}).start(); }, [fire]);
  if(!fire) return null;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}]}>
    {parts.map((q, i) => <Animated.View key={i} style={{position: 'absolute', width: q.s, height: q.s, borderRadius: i % 3 ? q.s : 2, backgroundColor: colors[i % colors.length],
      opacity: a.interpolate({inputRange: [0, .7, 1], outputRange: [1, 1, 0]}),
      transform: [{translateX: a.interpolate({inputRange: [0, 1], outputRange: [0, Math.cos(q.ang) * q.d]})}, {translateY: a.interpolate({inputRange: [0, 1], outputRange: [0, Math.sin(q.ang) * q.d + 30]})}, {rotate: a.interpolate({inputRange: [0, 1], outputRange: ['0deg', (i % 2 ? 1 : -1) * 220 + 'deg']})}, {scale: a.interpolate({inputRange: [0, .2, 1], outputRange: [.2, 1.2, .6]})}]}} />)}
  </View>;
}

type Props = { cards: Card[]; index: number; onIndex: (i: number) => void; onShare: (p: Card) => void; onShow: (p: Card) => void; onFlip?: (back: boolean) => void; flipSignal?: number; celebrate?: number };
export function CardStage({ cards, index, onIndex, onShare, onShow, onFlip, flipSignal = 0, celebrate = 0 }: Props){
  const p = cards[index] || cards[0];
  const motion = useMotionTilt();
  const drag = useRef({x: new Animated.Value(0), y: new Animated.Value(0)}).current;     // finger tilt
  const tiltX = useRef(Animated.add(motion.x, drag.x)).current, tiltY = useRef(Animated.add(motion.y, drag.y)).current;
  const flip = useRef(new Animated.Value(0)).current, slide = useRef(new Animated.Value(0)).current, lift = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current, jump = useRef(new Animated.Value(0)).current, press = useRef(new Animated.Value(0)).current;
  const lastDir = useRef(1), back = useRef(false), lastTap = useRef(0), lp = useRef<ReturnType<typeof setTimeout>>(undefined), moved = useRef(false), longed = useRef(false);
  const [burst, setBurst] = useState(0), [w, setW] = useState(340);
  const ref = useRef({p, index, cards, onIndex, onShare, onShow, onFlip});
  ref.current = {p, index, cards, onIndex, onShare, onShow, onFlip};

  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(bob, {toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true}), Animated.timing(bob, {toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true})])); l.start(); return () => l.stop(); }, []);
  const doFlip = () => { tap('medium'); back.current = !back.current; ref.current.onFlip?.(back.current); Animated.spring(flip, {toValue: back.current ? 1 : 0, useNativeDriver: true, friction: 7, tension: 45}).start(); };
  const flipRef = useRef(doFlip); flipRef.current = doFlip;
  useEffect(() => { if(flipSignal) flipRef.current(); }, [flipSignal]);
  useEffect(() => { // new card slides in
    slide.setValue(-lastDir.current);
    Animated.spring(slide, {toValue: 0, useNativeDriver: true, friction: 8, tension: 50}).start();
    if(back.current){ back.current = false; flip.setValue(0); ref.current.onFlip?.(false); }
  }, [index]);
  const jumpNow = () => { jump.setValue(0); Animated.sequence([Animated.spring(jump, {toValue: 1, useNativeDriver: true, speed: 40, bounciness: 0}), Animated.spring(jump, {toValue: 0, useNativeDriver: true, friction: 3, tension: 120})]).start(); };

  useEffect(() => {   // the card was just saved: it drops in, bounces and sparkles
    if(!celebrate) return;
    lift.setValue(-.9);
    Animated.spring(lift, {toValue: 0, useNativeDriver: true, friction: 5, tension: 60}).start(() => { setBurst(b => b + 1); jumpNow(); tap('success'); });
  }, [celebrate]);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      moved.current = false; longed.current = false;
      Animated.spring(press, {toValue: 1, useNativeDriver: true, speed: 30}).start();
      lp.current = setTimeout(() => { if(!moved.current){ longed.current = true; tap('success'); Animated.spring(press, {toValue: 0, useNativeDriver: true}).start(); ref.current.onShow(ref.current.p); } }, 480);
    },
    onPanResponderMove: (_, g) => {
      if(Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8){ moved.current = true; clearTimeout(lp.current); }
      drag.x.setValue(Math.max(-1, Math.min(1, g.dx / 150))); drag.y.setValue(Math.max(-1, Math.min(1, g.dy / 120)));
      slide.setValue(Math.abs(g.dx) > 40 && ref.current.cards.length > 1 ? -g.dx / (w * 2.2) : 0);
      lift.setValue(g.dy < -30 ? Math.min(1, -g.dy / 260) : 0);
    },
    onPanResponderRelease: (_, g) => {
      clearTimeout(lp.current);
      Animated.spring(press, {toValue: 0, useNativeDriver: true}).start();
      Animated.parallel([Animated.spring(drag.x, {toValue: 0, useNativeDriver: true, friction: 5}), Animated.spring(drag.y, {toValue: 0, useNativeDriver: true, friction: 5})]).start();
      if(longed.current) return;
      const {cards, index, onIndex, onShare, p} = ref.current;
      if(g.dy < -110 || (g.vy < -1.1 && g.dy < -40)){             // flick up to share
        tap('medium');
        Animated.timing(lift, {toValue: 2.4, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true}).start(() => {
          onShare(p); lift.setValue(-.6); Animated.spring(lift, {toValue: 0, useNativeDriver: true, friction: 6}).start();
        });
        return;
      }
      Animated.spring(lift, {toValue: 0, useNativeDriver: true}).start();
      if(cards.length > 1 && Math.abs(g.dx) > 70 && (Math.abs(g.dx) > 120 || Math.abs(g.vx) > .9) && Math.abs(g.dx) > Math.abs(g.dy) * 1.4){   // swipe between cards
        tap();
        const dir = g.dx < 0 ? 1 : -1, next = (index + dir + cards.length) % cards.length;
        lastDir.current = dir; Animated.timing(slide, {toValue: dir, duration: 160, useNativeDriver: true}).start(() => onIndex(next));
        return;
      }
      Animated.spring(slide, {toValue: 0, useNativeDriver: true}).start();
      if(!moved.current){
        const now = Date.now();
        if(now - lastTap.current < 300){ lastTap.current = 0; clearTimeout(tapT.current); tap('success'); setBurst(b => b + 1); jumpNow(); }
        else { lastTap.current = now; tapT.current = setTimeout(() => flipRef.current(), 300); }
      }
    },
  })).current;
  const tapT = useRef<ReturnType<typeof setTimeout>>(undefined);

  const f = funOf(p);
  const tiltT = [{perspective: 1000},
    {translateX: slide.interpolate({inputRange: [-1, 0, 1], outputRange: [w * 1.1, 0, -w * 1.1]})},
    {translateY: Animated.add(bob.interpolate({inputRange: [0, 1], outputRange: [0, -6]}), lift.interpolate({inputRange: [-1, 0, 3], outputRange: [140, 0, -900]}))},
    {rotateZ: slide.interpolate({inputRange: [-1, 0, 1], outputRange: ['10deg', '0deg', '-10deg']})},
    {rotateX: tiltY.interpolate({inputRange: [-2, 2], outputRange: ['22deg', '-22deg'], extrapolate: 'clamp'})},
    {rotateY: tiltX.interpolate({inputRange: [-2, 2], outputRange: ['-26deg', '26deg'], extrapolate: 'clamp'})},
    {scale: press.interpolate({inputRange: [0, 1], outputRange: [1, .97]})}];
  const side = (o: number) => [...tiltT, {rotateY: flip.interpolate({inputRange: [0, 1], outputRange: [o + 'deg', o + 180 + 'deg']})}];
  return <View onLayout={e => setW(e.nativeEvent.layout.width)}>
    <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel="Your card. Tap to flip, swipe for other cards, flick up to share, long-press to show full screen">
      {/* soft coloured shadow that follows the card */}
      {Platform.OS !== 'web' && <Animated.View pointerEvents="none" style={[st.shadow, {backgroundColor: f.accent === '#ffffff' ? f.bg : f.accent, opacity: .16, transform: [{translateX: tiltX.interpolate({inputRange: [-2, 2], outputRange: [24, -24], extrapolate: 'clamp'})}, {scaleX: bob.interpolate({inputRange: [0, 1], outputRange: [1, .92]})}]}]} />}
      <Animated.View style={{transform: side(0), backfaceVisibility: 'hidden'}}><LiveCard p={p} live tilt={{x: tiltX, y: tiltY}} jump={jump} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, {transform: side(180), backfaceVisibility: 'hidden'}]}><QrBack p={p} /></Animated.View>
      <Burst fire={burst} colors={[f.accent, f.a2, f.a3, OR]} />
    </View>
    {cards.length > 1 && <View style={st.dots}>{cards.map((_, i) => <View key={i} style={[st.dot, i === index && {width: 22, backgroundColor: OR}]} />)}</View>}
  </View>;
}

const st = StyleSheet.create({
  face: {aspectRatio: 1.6, borderRadius: 22, overflow: 'hidden'},
  shadow: {position: 'absolute', left: '18%', right: '18%', bottom: -10, height: 18, borderRadius: 18},
  dots: {flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14},
  dot: {width: 7, height: 7, borderRadius: 4, backgroundColor: '#8888'},
});
