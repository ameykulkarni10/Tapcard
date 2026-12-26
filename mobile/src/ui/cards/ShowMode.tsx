// Show mode: long-press the card to hold it up for someone. Full screen, screen at full brightness,
// card on one side and a big QR code on the other. Tap to switch, close to go back.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { useKeepAwake } from 'expo-keep-awake';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, cardLink, funOf, hasProfile } from '../../lib/core';
import { LiveCard } from './LiveCard';
import { useMotionTilt } from './Stage';
import { tap } from '../kit';
import { F, OR } from '../theme';

function Inner({ p, onClose }: { p: Card; onClose: () => void }){
  useKeepAwake();
  const insets = useSafeAreaInsets(), tilt = useMotionTilt();
  const [qr, setQr] = useState(true);
  const a = useRef(new Animated.Value(0)).current;
  const f = funOf(p);
  useEffect(() => {
    Animated.spring(a, {toValue: 1, useNativeDriver: true, friction: 7}).start();
    if(Platform.OS === 'web') return;
    let prev: number | null = null;
    Brightness.getBrightnessAsync().then(b => { prev = b; return Brightness.setBrightnessAsync(1); }).catch(() => {});
    return () => { if(prev !== null) Brightness.setBrightnessAsync(prev).catch(() => {}); };
  }, []);
  return <View style={[st.wrap, {backgroundColor: f.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20}]}>
    <View style={[StyleSheet.absoluteFill, {backgroundColor: '#0c0c0d', opacity: .88}]} />
    <Pressable onPress={onClose} accessibilityLabel="Close show mode" style={st.x}><Text style={{color: '#fff', fontSize: 26, lineHeight: 28}}>×</Text></Pressable>
    <Animated.View style={{flex: 1, justifyContent: 'center', paddingHorizontal: 22, opacity: a, transform: [{scale: a.interpolate({inputRange: [0, 1], outputRange: [.85, 1]})}]}}>
      <Pressable onPress={() => { tap('medium'); setQr(!qr); }}>
        {qr && hasProfile(p) ? <View style={st.qrBox}>
          <QRCode value={cardLink(p)} size={260} ecl="H" logo={require('../../../assets/qr-logo.png')} logoSize={54} logoBorderRadius={14} logoBackgroundColor="#fff" logoMargin={3} />
          <Text style={{fontFamily: F.xb, fontSize: 24, letterSpacing: -.6, color: '#111', marginTop: 16}}>{p.name}</Text>
          {!!(p.title || p.org) && <Text style={{fontFamily: F.m, fontSize: 15, color: '#555', marginTop: 2, textAlign: 'center'}}>{[p.title, p.org].filter(Boolean).join(' · ')}</Text>}
        </View> : <LiveCard p={p} live tilt={tilt} />}
      </Pressable>
      <Text style={{fontFamily: F.sb, fontSize: 15, color: '#fff', textAlign: 'center', marginTop: 22}}>{qr ? 'Scan with any phone camera to save my contact' : 'Tap to show the QR code'}</Text>
      <Text style={{fontFamily: F.r, fontSize: 13, color: '#ffffffaa', textAlign: 'center', marginTop: 6}}>{qr ? 'Tap the code to show the card' : ''}</Text>
    </Animated.View>
    <View style={{flexDirection: 'row', justifyContent: 'center'}}><View style={[st.pill]}><View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: OR}} /><Text style={{fontFamily: F.sb, fontSize: 13, color: '#fff'}}>Show mode · screen stays bright</Text></View></View>
  </View>;
}

export function ShowMode({ p, onClose }: { p: Card | null; onClose: () => void }){
  return <Modal visible={!!p} animationType="fade" onRequestClose={onClose} statusBarTranslucent>{p && <Inner p={p} onClose={onClose} />}</Modal>;
}

const st = StyleSheet.create({
  wrap: {flex: 1},
  x: {position: 'absolute', top: 50, right: 18, zIndex: 5, width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff26', alignItems: 'center', justifyContent: 'center'},
  qrBox: {backgroundColor: '#fff', borderRadius: 32, padding: 26, alignItems: 'center'},
  pill: {flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff1f', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999},
});
