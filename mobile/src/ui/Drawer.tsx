// Side menu + round scan button, shared by every screen.
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { F, OR, useColors } from './theme';
import { useApp } from '../lib/store';
import { Logo } from './Logo';

const Ctx = createContext({ open: () => {}, close: () => {} });
export const useDrawer = () => useContext(Ctx);

type Item = { href: string; label: string; icon: (c: string) => React.ReactNode; badge?: boolean };
const I = (d: string) => (c: string) => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={d} /></Svg>;
const ITEMS: Item[] = [
  {href: '/', label: 'My card', icon: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round"><Rect x={3} y={5} width={18} height={14} rx={3} /><Path d="M7 10h6M7 14h4" /></Svg>},
  {href: '/edit', label: 'Edit card', icon: I('M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4')},
  {href: '/leads', label: 'Leads', icon: I('M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM22 19v-1a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8'), badge: true},
  {href: '/scan', label: 'Scan', icon: I('M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10')},
  {href: '/meeting', label: 'Instant meeting', icon: I('M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v4')},
  {href: '/badges', label: 'Scan event badges', icon: I('M6 3h12v18H6zM10 3v3h4V3M9 11h6M9 15h6')},
  {href: '/kiosk', label: 'Visitor kiosk', icon: I('M4 4h16v11H4zM8 21h8M12 15v6M9 9h6')},
  {href: '/report', label: 'Event report', icon: I('M4 20V10M10 20V4M16 20v-7M22 20H2')},
  {href: '/settings', label: 'Settings', icon: c => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round"><Circle cx={12} cy={12} r={3} /><Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Svg>},
];
const W = Math.min(320, Dimensions.get('window').width * .84);
const HIDE_FAB = ['/badges', '/scan', '/kiosk', '/welcome', '/meeting', '/report', '/edit'];

export function DrawerHost({ children }: { children: React.ReactNode }){
  const [shown, setShown] = useState(false);
  const x = useRef(new Animated.Value(-W)).current;
  const c = useColors(), insets = useSafeAreaInsets(), path = usePathname();
  const count = useApp(s => s.contacts.length);
  const open = () => { setShown(true); Animated.spring(x, {toValue: 0, useNativeDriver: true, bounciness: 4, speed: 16}).start(); };
  const close = () => Animated.timing(x, {toValue: -W, duration: 200, useNativeDriver: true}).start(() => setShown(false));
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dy) < 20,
    onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
    onPanResponderRelease: (_, g) => g.dx < -W / 4 ? close() : Animated.spring(x, {toValue: 0, useNativeDriver: true}).start(),
  })).current;
  useEffect(() => { if(shown) close(); }, [path]);
  useEffect(() => { if(!shown) return; const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => sub.remove(); }, [shown]);
  const go = (h: string) => { Haptics.selectionAsync().catch(() => {}); close(); if(h !== path) router.navigate(h as any); };
  return <Ctx.Provider value={{open, close}}>
    {children}
    {!HIDE_FAB.includes(path) && !path.startsWith('/lead/') && <ScanFab bottom={insets.bottom} />}
    {shown && <>
      <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor: '#000', opacity: x.interpolate({inputRange: [-W, 0], outputRange: [0, .45]})}]}><Pressable style={{flex: 1}} onPress={close} accessibilityLabel="Close menu" /></Animated.View>
      <Animated.View {...pan.panHandlers} style={[s.side, {width: W, backgroundColor: c.surf, paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18, transform: [{translateX: x}]}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, marginBottom: 22}}>
          <Logo size={40} />
          <Text style={{fontFamily: F.xb, fontSize: 26, letterSpacing: -1.2, color: c.ink}}>tapp<Text style={{color: OR}}>io</Text></Text>
        </View>
        {ITEMS.map((it, i) => {
          const on = path === it.href;
          return <Pressable key={it.href} onPress={() => go(it.href)} style={({ pressed }) => [s.item, {backgroundColor: on ? c.dark : pressed ? c.field : 'transparent'}]}>
            {it.icon(on ? '#fff' : c.ink)}
            <Text style={{flex: 1, fontFamily: F.sb, fontSize: 16, color: on ? '#fff' : c.ink}}>{it.label}</Text>
            {it.badge && count > 0 && <View style={s.badge}><Text style={{color: '#fff', fontFamily: F.b, fontSize: 12}}>{count}</Text></View>}
          </Pressable>;
        })}
        <Text style={{marginTop: 'auto', paddingHorizontal: 20, color: c.mute, fontFamily: F.r, fontSize: 12}}>Everything stays on this phone.</Text>
      </Animated.View>
    </>}
  </Ctx.Provider>;
}

function ScanFab({ bottom }: { bottom: number }){
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.loop(Animated.timing(pulse, {toValue: 1, duration: 2200, useNativeDriver: true})).start(); }, []);
  return <View pointerEvents="box-none" style={[s.fabWrap, {bottom: bottom + 18}]}>
    <Animated.View pointerEvents="none" style={[s.ring, {opacity: pulse.interpolate({inputRange: [0, 1], outputRange: [.5, 0]}), transform: [{scale: pulse.interpolate({inputRange: [0, 1], outputRange: [1, 1.5]})}]}]} />
    <Pressable accessibilityLabel="Scan" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); router.navigate('/scan'); }}
      style={({ pressed }) => [s.fab, {transform: [{scale: pressed ? .9 : 1}]}]}>
      <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10" /></Svg>
    </Pressable>
  </View>;
}

const s = StyleSheet.create({
  side: {position: 'absolute', top: 0, bottom: 0, left: 0, borderTopRightRadius: 28, borderBottomRightRadius: 28, elevation: 24, shadowColor: '#000', shadowOpacity: .25, shadowRadius: 24},
  item: {flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 12, paddingHorizontal: 14, height: 52, borderRadius: 16},
  badge: {backgroundColor: OR, borderRadius: 10, minWidth: 22, height: 22, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center'},
  fabWrap: {position: 'absolute', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 96, height: 96},
  fab: {width: 68, height: 68, borderRadius: 34, backgroundColor: OR, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff', elevation: 10, shadowColor: OR, shadowOpacity: .45, shadowRadius: 14, shadowOffset: {width: 0, height: 8}},
  ring: {position: 'absolute', width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: OR},
});
