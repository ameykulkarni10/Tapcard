// Scan: someone's Tappio QR (or any contact QR), with event mode and a route to the badge scanner.
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { Contact, parseBadge, parseCardText } from '../lib/core';
import { cardTextAvailable, readCardText } from '../../modules/card-text';
import { Btn, P, Screen, tap, useToast } from '../ui/kit';
import { EventBar } from '../ui/EventBar';
import { SaveLead } from '../ui/SaveLead';
import { MeetBanner } from '../ui/MeetBanner';
import { F, OR, useColors } from '../ui/theme';

export default function Scan(){
  const c = useColors(), toast = useToast();
  const [perm, ask] = useCameraPermissions();
  const [active, setActive] = useState(true), [found, setFound] = useState<Partial<Contact> | null>(null);
  const last = useRef({v: '', at: 0});
  useFocusEffect(useCallback(() => { setActive(true); return () => setActive(false); }, []));
  const onScan = ({ data }: { data: string }) => {
    if(found || (data === last.current.v && Date.now() - last.current.at < 4000)) return;
    last.current = {v: data, at: Date.now()};
    const {p, id} = parseBadge(data);
    if(!p.name && !p.email && !p.tel){ toast(id ? 'That looks like an event badge. Use Scan event badges.' : 'Not a contact QR code', true); return; }
    tap('success'); setFound({...p, badge: id || undefined, src: id ? 'badge' : 'qr'});
  };
  const [reading, setReading] = useState(false);
  const paper = async () => {
    tap('medium');
    try{
      const pr = await ImagePicker.requestCameraPermissionsAsync();
      if(!pr.granted){ toast('Allow the camera to photograph paper cards', true); return; }
      setActive(false);
      const r = await ImagePicker.launchCameraAsync({mediaTypes: ['images'], quality: .9});
      if(r.canceled || !r.assets?.[0]) return;
      setReading(true);
      const text = await readCardText(r.assets[0].uri);
      const p = parseCardText(text);
      if(!p.name && !p.email && !p.tel){ toast('Could not read that card. Try again in good light, with the card filling the photo.', true); return; }
      tap('success'); setFound({...p, src: 'paper'});
    }catch(e: any){ toast(e?.message || 'Could not read the card', true); }
    finally{ setReading(false); setActive(true); }
  };
  return <Screen title="Scan" sub="Point at someone's QR code">
    <EventBar />
    <MeetBanner style={{marginBottom: 14}} />
    <Pressable onPress={() => { tap('medium'); router.navigate('/badges'); }} style={({ pressed }) => [s.cta, {backgroundColor: c.dark, transform: [{scale: pressed ? .98 : 1}]}]}>
      <View style={s.ctaI}><Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round"><Path d="M6 3h12v18H6zM10 3v3h4V3M9 11h6M9 15h6M9 18h3" /></Svg></View>
      <View style={{flex: 1}}><Text style={{color: '#fff', fontFamily: F.b, fontSize: 16}}>Scan event badges</Text><Text style={{color: '#bdbdbb', fontFamily: F.m, fontSize: 13}}>Rapid lead capture at your stand</Text></View>
      <Text style={{color: OR, fontSize: 28}}>›</Text>
    </Pressable>
    {cardTextAvailable && <Pressable onPress={paper} disabled={reading} style={({ pressed }) => [s.cta, {backgroundColor: c.surf, borderWidth: 1, borderColor: c.line, transform: [{scale: pressed ? .98 : 1}]}]}>
      <View style={[s.ctaI, {backgroundColor: c.dark}]}><Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round"><Path d="M3 7h3l2-3h8l2 3h3v12H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></Svg></View>
      <View style={{flex: 1}}><Text style={{color: c.ink, fontFamily: F.b, fontSize: 16}}>{reading ? 'Reading the card…' : 'Photo of a paper card'}</Text><Text style={{color: c.mute, fontFamily: F.m, fontSize: 13}}>Tappio reads the details on your phone</Text></View>
      <Text style={{color: OR, fontSize: 28}}>›</Text>
    </Pressable>}
    <View style={s.camBox}>
      {perm?.granted
        ? (active && <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{barcodeTypes: ['qr']}} onBarcodeScanned={found ? undefined : onScan} />)
        : <View style={s.ask}><P style={{color: '#fff', textAlign: 'center', marginBottom: 12}}>Tappio needs the camera to scan QR codes. Nothing is recorded or uploaded.</P><Btn label="Allow camera" onPress={ask} /></View>}
      <View pointerEvents="none" style={s.frame}><View style={[s.cn, {left: 0, top: 0, borderRightWidth: 0, borderBottomWidth: 0}]} /><View style={[s.cn, {right: 0, top: 0, borderLeftWidth: 0, borderBottomWidth: 0}]} /><View style={[s.cn, {left: 0, bottom: 0, borderRightWidth: 0, borderTopWidth: 0}]} /><View style={[s.cn, {right: 0, bottom: 0, borderLeftWidth: 0, borderTopWidth: 0}]} /></View>
    </View>
    <P mute style={{textAlign: 'center', marginTop: 12, fontSize: 13}}>Works with Tappio cards and most contact QR codes (vCard, MECARD).</P>
    <SaveLead found={found} onClose={n => { setFound(null); if(n) last.current.at = Date.now(); }} />
  </Screen>;
}

const s = StyleSheet.create({
  cta: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, marginBottom: 14},
  ctaI: {width: 44, height: 44, borderRadius: 14, backgroundColor: OR, alignItems: 'center', justifyContent: 'center'},
  camBox: {aspectRatio: .9, borderRadius: 26, overflow: 'hidden', backgroundColor: '#000'},
  ask: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  frame: {position: 'absolute', left: '15%', right: '15%', top: '15%', bottom: '15%'},
  cn: {position: 'absolute', width: 36, height: 36, borderColor: '#fff', borderWidth: 4, borderRadius: 6},
});
