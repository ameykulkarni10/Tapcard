// Shared building blocks: screens, buttons, fields, chips, toasts, sheets.
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import { F, useColors } from './theme';
import { useDrawer } from './Drawer';

export const tap = (kind: 'light' | 'medium' | 'success' | 'error' = 'light') => {
  if(Platform.OS === 'web') return;
  if(kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else if(kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
};

// ---------- toast ----------
const ToastCtx = createContext<(t: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: React.ReactNode }){
  const [msg, setMsg] = useState<{t: string; bad?: boolean} | null>(null);
  const a = useRef(new Animated.Value(0)).current, timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const insets = useSafeAreaInsets();
  const show = useCallback((t: string, bad?: boolean) => {
    setMsg({t, bad}); tap(bad ? 'error' : 'light');
    Animated.spring(a, {toValue: 1, useNativeDriver: true, speed: 18}).start();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(a, {toValue: 0, duration: 220, useNativeDriver: true}).start(), 2600);
  }, [a]);
  return <ToastCtx.Provider value={show}>
    {children}
    {msg && <Animated.View pointerEvents="none" style={[st.toast, {bottom: insets.bottom + 110, backgroundColor: msg.bad ? '#c92a2a' : '#111', opacity: a, transform: [{translateY: a.interpolate({inputRange: [0, 1], outputRange: [20, 0]})}]}]}>
      <Text style={st.toastT}>{msg.t}</Text>
    </Animated.View>}
  </ToastCtx.Provider>;
}

// ---------- screen with header ----------
export function Screen({ title, sub, children, scroll = true, right, pad = true }: { title: string; sub?: string; children: React.ReactNode; scroll?: boolean; right?: React.ReactNode; pad?: boolean }){
  const c = useColors(), insets = useSafeAreaInsets(), drawer = useDrawer();
  const body = scroll
    ? <ScrollView contentContainerStyle={{padding: pad ? 18 : 0, paddingBottom: insets.bottom + 130}} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    : <View style={{flex: 1}}>{children}</View>;
  return <View style={{flex: 1, backgroundColor: c.bg}}>
    <View style={[st.hd, {paddingTop: insets.top + 10, borderBottomColor: c.line, backgroundColor: c.bg}]}>
      <Pressable accessibilityLabel="Open menu" onPress={() => { tap(); drawer.open(); }} style={[st.hb, {backgroundColor: c.surf, borderColor: c.line}]} hitSlop={8}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2.2} strokeLinecap="round"><Path d="M4 7h16M4 12h16M4 17h10" /></Svg>
      </Pressable>
      <View style={{flex: 1}}>
        <Text style={[st.h1, {color: c.ink}]} numberOfLines={1}>{title}</Text>
        {!!sub && <Text style={{color: c.mute, fontFamily: F.m, fontSize: 13}} numberOfLines={1}>{sub}</Text>}
      </View>
      {right}
    </View>
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView>
  </View>;
}

// ---------- buttons ----------
type BtnProps = { label: string; onPress?: () => void; kind?: 'pri' | 'sec' | 'dark' | 'ghost' | 'danger'; small?: boolean; style?: ViewStyle; disabled?: boolean; icon?: React.ReactNode; flex?: boolean; color?: string };
export function Btn({ label, onPress, kind = 'pri', small, style, disabled, icon, flex, color }: BtnProps){
  const c = useColors();
  const bg = kind === 'pri' ? c.or : kind === 'dark' ? c.dark : kind === 'danger' ? 'transparent' : kind === 'ghost' ? 'transparent' : c.surf;
  const fg = color || (kind === 'pri' || kind === 'dark' ? '#fff' : kind === 'danger' ? c.danger : c.ink);
  return <Pressable disabled={disabled} accessibilityRole="button" onPress={() => { tap(); onPress?.(); }}
    style={({ pressed }) => [st.btn, small && st.btnS, flex && {flex: 1}, {backgroundColor: bg, borderColor: kind === 'sec' ? c.line : kind === 'danger' ? c.danger + '55' : bg, opacity: disabled ? .45 : 1, transform: [{scale: pressed ? .96 : 1}]}, style]}>
    {icon}
    <Text style={[st.btnT, small && {fontSize: 14}, {color: fg}]} numberOfLines={1}>{label}</Text>
  </Pressable>;
}

export function Row({ children, gap = 8, style, wrap }: { children: React.ReactNode; gap?: number; style?: ViewStyle; wrap?: boolean }){
  return <View style={[{flexDirection: 'row', gap, alignItems: 'center', flexWrap: wrap ? 'wrap' : 'nowrap'}, style]}>{children}</View>;
}

// ---------- inputs ----------
export function Field({ label, hint, style, ...p }: TextInputProps & { label: string; hint?: string }){
  const c = useColors();
  return <View style={{gap: 6, marginBottom: 12, flex: (style as any)?.flex}}>
    <Text style={{fontFamily: F.sb, fontSize: 13, color: c.mute}}>{label}</Text>
    <TextInput placeholderTextColor={c.mute + '99'} {...p} style={[st.input, {backgroundColor: c.field, borderColor: c.line, color: c.ink}, p.multiline && {minHeight: 84, textAlignVertical: 'top', paddingTop: 12}]} />
    {!!hint && <Text style={{fontSize: 12, color: c.mute, fontFamily: F.r}}>{hint}</Text>}
  </View>;
}

export function Chip({ label, on, onPress, color }: { label: string; on?: boolean; onPress?: () => void; color?: string }){
  const c = useColors(), col = color || c.dark;
  return <Pressable onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [st.chip, {backgroundColor: on ? col : c.surf, borderColor: on ? col : c.line, transform: [{scale: pressed ? .95 : 1}]}]}>
    <Text style={{fontFamily: F.sb, fontSize: 14, color: on ? '#fff' : c.ink}}>{label}</Text>
  </Pressable>;
}

export function Panel({ children, style }: { children: React.ReactNode; style?: ViewStyle }){
  const c = useColors();
  return <View style={[st.panel, {backgroundColor: c.surf, borderColor: c.line}, style]}>{children}</View>;
}
export function H({ children, style }: { children: React.ReactNode; style?: any }){
  const c = useColors();
  return <Text style={[{fontFamily: F.xb, fontSize: 20, letterSpacing: -.6, color: c.ink, marginBottom: 10}, style]}>{children}</Text>;
}
export function P({ children, style, mute }: { children: React.ReactNode; style?: any; mute?: boolean }){
  const c = useColors();
  return <Text style={[{fontFamily: F.r, fontSize: 15, lineHeight: 21, color: mute ? c.mute : c.ink}, style]}>{children}</Text>;
}
export function Label({ children }: { children: React.ReactNode }){
  const c = useColors();
  return <Text style={{fontFamily: F.b, fontSize: 11, letterSpacing: 1.4, color: c.mute, textTransform: 'uppercase', marginTop: 18, marginBottom: 8}}>{children}</Text>;
}

// ---------- bottom sheet ----------
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }){
  const c = useColors(), insets = useSafeAreaInsets();
  return <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
    <Pressable style={st.scrim} onPress={onClose} />
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{maxHeight: '92%'}}>
      <View style={[st.sheet, {backgroundColor: c.surf, paddingBottom: insets.bottom + 18}]}>
        <View style={[st.grab, {backgroundColor: c.line}]} />
        <Row style={{marginBottom: 6}}>
          {!!title && <Text style={{flex: 1, fontFamily: F.xb, fontSize: 22, letterSpacing: -.7, color: c.ink}}>{title}</Text>}
          <Pressable accessibilityLabel="Close" onPress={onClose} style={[st.x, {backgroundColor: c.field}]} hitSlop={8}><Text style={{fontSize: 22, color: c.ink, lineHeight: 24}}>×</Text></Pressable>
        </Row>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom: 10}}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

// A list option inside sheets (export targets, languages, events…)
export function Option({ title, sub, onPress, badge, badgeColor, selected }: { title: string; sub?: string; onPress: () => void; badge?: string; badgeColor?: string; selected?: boolean }){
  const c = useColors();
  return <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [st.opt, {borderColor: selected ? c.or : c.line, backgroundColor: pressed ? c.field : c.surf}]}>
    {!!badge && <View style={[st.optB, {backgroundColor: badgeColor || c.dark}]}><Text style={{color: '#fff', fontFamily: F.xb, fontSize: 13}}>{badge}</Text></View>}
    <View style={{flex: 1}}>
      <Text style={{fontFamily: F.sb, fontSize: 16, color: c.ink}}>{title}</Text>
      {!!sub && <Text style={{fontFamily: F.r, fontSize: 13, color: c.mute, marginTop: 2}}>{sub}</Text>}
    </View>
    <Text style={{color: selected ? c.or : c.mute, fontSize: 20}}>{selected ? '✓' : '›'}</Text>
  </Pressable>;
}

export const st = StyleSheet.create({
  hd: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth},
  hb: {width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  h1: {fontFamily: F.xb, fontSize: 24, letterSpacing: -.9},
  btn: {minHeight: 50, paddingHorizontal: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderWidth: 1},
  btnS: {minHeight: 40, paddingHorizontal: 14, borderRadius: 12},
  btnT: {fontFamily: F.b, fontSize: 16, letterSpacing: -.2},
  input: {minHeight: 50, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, fontFamily: F.r},
  chip: {paddingHorizontal: 14, minHeight: 38, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  panel: {borderRadius: 22, borderWidth: 1, padding: 16},
  toast: {position: 'absolute', alignSelf: 'center', maxWidth: '90%', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, zIndex: 999, elevation: 20},
  toastT: {color: '#fff', fontFamily: F.sb, fontSize: 14, textAlign: 'center'},
  scrim: {position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0008'},
  sheet: {borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10},
  grab: {width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 10},
  x: {width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto'},
  opt: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 8},
  optB: {width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
});
