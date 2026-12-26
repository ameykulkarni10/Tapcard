// Home: the card (drag to tilt, tap to flip to its QR), quick actions and today's activity.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../lib/store';
import { cardLink, dayStart, hasProfile, vcard } from '../lib/core';
import { shareFile, safeName, shareText } from '../lib/files';
import { Btn, Chip, H, P, Panel, Row, Screen, tap, useToast } from '../ui/kit';
import { CardStage } from '../ui/cards/Stage';
import { ShowMode } from '../ui/cards/ShowMode';
import { Card } from '../lib/core';
import { Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { CardsView } from '../ui/CardsView';
import { addToGoogleWallet, useGoogleWallet } from '../lib/wallet';
import { MeetBanner } from '../ui/MeetBanner';
import { F, useColors } from '../ui/theme';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const ICON = {
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2',
  contact: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 8v6M16 11h6',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  show: 'M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0z',
};

export default function Home(){
  const c = useColors(), toast = useToast();
  const cards = useApp(s => s.cards), active = useApp(s => s.active), setActive = useApp(s => s.setActive), contacts = useApp(s => s.contacts), ev = useApp(s => s.event);
  const p = cards[active] || cards[0];
  const [back, setBack] = useState(false), [flipSig, setFlipSig] = useState(0), [tab, setTab] = useState<'me' | 'cards'>('me'), [show, setShow] = useState<Card | null>(null);
  const params = useLocalSearchParams<{saved?: string}>();
  const [cele, setCele] = useState(0), banner = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if(!params.saved) return;
    setTab('me'); setCele(n => n + 1);
    banner.setValue(0);
    Animated.sequence([Animated.spring(banner, {toValue: 1, useNativeDriver: true, friction: 7}), Animated.delay(2600), Animated.timing(banner, {toValue: 0, duration: 260, useNativeDriver: true})]).start();
    router.setParams({saved: undefined});
  }, [params.saved]);
  const gw = useGoogleWallet(), [gwBusy, setGwBusy] = useState(false);
  const toWallet = async () => {
    if(!need() || gwBusy) return;
    tap('medium'); setGwBusy(true);
    try{ await addToGoogleWallet(p); }catch(e: any){ toast(e?.message || 'Could not add to Google Wallet', true); }
    finally{ setGwBusy(false); }
  };
  const first = (p.name || '').split(' ')[0];
  const today = contacts.filter(k => k.at >= dayStart()).length, hot = contacts.filter(k => k.rating === 'hot').length;
  const due = contacts.filter(k => k.remindAt && k.remindAt <= Date.now() + 864e5 && !(k.followedAt && k.followedAt >= (k.remindSet || 0))).length;
  const need = () => { if(hasProfile(p)) return true; toast('Add your details first'); router.navigate('/edit'); return false; };
  const actions: [keyof typeof ICON, string, () => void][] = [
    ['share', 'Share link', () => need() && shareText((p.name ? p.name + (p.title ? ', ' + p.title : '') + '\n' : '') + cardLink(p), 'My card')],
    ['qr', back ? 'Show card' : 'Flip to QR', () => setFlipSig(n => n + 1)],
    ['show', 'Show mode', () => need() && setShow(p)],
    ['edit', 'Edit card', () => router.navigate('/edit')],
  ];
  const seg = <View style={[s.seg, {backgroundColor: c.surf, borderColor: c.line}]}>
    {([['me', 'My card'], ['cards', 'Cards' + (contacts.length ? ' · ' + contacts.length : '')]] as const).map(([k, l]) => <Pressable key={k} onPress={() => { tap(); setTab(k); }} style={[s.segB, tab === k && {backgroundColor: c.dark}]}>
      <Text style={{fontFamily: F.b, fontSize: 14, color: tab === k ? '#fff' : c.ink}}>{l}</Text></Pressable>)}
  </View>;
  if(tab === 'cards') return <Screen title="Cards" sub="Everyone you've met">{seg}<CardsView /></Screen>;
  return <Screen title="My card" sub={ev.on && ev.name ? 'Event mode · ' + ev.name : undefined}>
    {seg}
    <Text style={{fontFamily: F.m, fontSize: 15, color: c.mute}}>{greet()}</Text>
    <Text style={{fontFamily: F.xb, fontSize: 32, letterSpacing: -1.4, color: c.ink, marginBottom: 16}}>{first || 'Welcome'}<Text style={{color: c.or}}>.</Text></Text>

    <Animated.View pointerEvents="none" style={[s.saved, {backgroundColor: c.ok, opacity: banner, transform: [{translateY: banner.interpolate({inputRange: [0, 1], outputRange: [-14, 0]})}]}]}>
      <Text style={{color: '#fff', fontFamily: F.b, fontSize: 14}}>✓  Card saved. Here it is!</Text>
    </Animated.View>
    <CardStage cards={cards} index={active} onIndex={setActive} onFlip={setBack} flipSignal={flipSig} celebrate={cele}
      onShare={k => hasProfile(k) ? shareText((k.name ? k.name + (k.title ? ', ' + k.title : '') + '\n' : '') + cardLink(k), 'My card') : need()}
      onShow={k => hasProfile(k) ? setShow(k) : need()} />
    <Tips back={back} many={cards.length > 1} />
    <ShowMode p={show} onClose={() => setShow(null)} />

    {!hasProfile(p) && <Panel style={{marginTop: 16, backgroundColor: c.orSoft, borderColor: c.or + '44'}}>
      <H style={{fontSize: 18}}>Set up your card</H>
      <P mute>Add your name and contact details. People you meet scan your QR code and save you.</P>
      <Btn label="Add my details" onPress={() => router.navigate('/edit')} style={{marginTop: 12}} />
    </Panel>}

    <View style={s.acts}>
      {actions.map(([k, label, fn]) => <Pressable key={k} onPress={() => { tap(); fn(); }} style={({ pressed }) => [s.act, {transform: [{scale: pressed ? .92 : 1}]}]}>
        <View style={[s.actI, {backgroundColor: k === 'share' ? c.or : c.surf, borderColor: k === 'share' ? c.or : c.line}]}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={k === 'share' ? '#fff' : c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={ICON[k]} /></Svg>
        </View>
        <Text style={{fontFamily: F.sb, fontSize: 12, color: c.ink, marginTop: 6}} numberOfLines={1}>{label}</Text>
      </Pressable>)}
    </View>
    {gw && <Pressable onPress={toWallet} disabled={gwBusy} accessibilityLabel="Add to Google Wallet" style={({ pressed }) => [s.gw, {opacity: gwBusy ? .7 : 1, transform: [{scale: pressed ? .97 : 1}]}]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2H5a2 2 0 0 1-2-2zM16 13.5h.01" /></Svg>
      <Text style={{color: '#fff', fontFamily: F.b, fontSize: 15}}>{gwBusy ? 'Making your pass…' : 'Add to Google Wallet'}</Text>
    </Pressable>}

    <MeetBanner style={{marginTop: 22}} />
    <Pressable onPress={() => { tap(); router.navigate('/leads'); }} style={({ pressed }) => [s.today, {backgroundColor: c.dark, transform: [{scale: pressed ? .98 : 1}]}]}>
      <Text style={{fontFamily: F.b, fontSize: 11, letterSpacing: 1.4, color: '#a8a8a6', textTransform: 'uppercase'}}>Today</Text>
      <Row style={{marginTop: 10, gap: 0}}>
        {[[today, 'Met today'], [hot, 'Hot leads'], [due, 'Follow-ups due']].map(([n, l], i) => <View key={l as string} style={{flex: 1, borderLeftWidth: i ? 1 : 0, borderLeftColor: '#ffffff1f', paddingLeft: i ? 14 : 0}}>
          <Text style={{fontFamily: F.xb, fontSize: 28, letterSpacing: -1, color: i === 1 && n ? c.or : '#fff'}}>{n}</Text>
          <Text style={{fontFamily: F.m, fontSize: 12, color: '#bdbdbb'}}>{l}</Text>
        </View>)}
      </Row>
      <Text style={{fontFamily: F.sb, fontSize: 13, color: c.or, marginTop: 12}}>See all leads ›</Text>
    </Pressable>
  </Screen>;
}

const s = StyleSheet.create({
  gw: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#000', borderRadius: 99, paddingVertical: 14, marginTop: 14},
  saved: {alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 99, marginBottom: 12},
  acts: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 22},
  seg: {flexDirection: 'row', alignSelf: 'center', borderWidth: 1, borderRadius: 999, padding: 4, marginBottom: 18},
  segB: {paddingHorizontal: 22, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center'},
  act: {alignItems: 'center', flex: 1},
  actI: {width: 58, height: 58, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  today: {borderRadius: 24, padding: 18, marginTop: 22},
});

// Rotating gesture tips under the card
function Tips({ back, many }: { back: boolean; many: boolean }){
  const c = useColors();
  const tips = back ? ['Let them scan this. No app needed.'] : ['Tap to flip to your QR code', 'Tilt your phone to catch the light', 'Flick the card up to share it', 'Hold the card for show mode', 'Double-tap for a surprise', ...(many ? ['Swipe for your other cards'] : [])];
  const [i, setI] = useState(0); const a = useRef(new Animated.Value(1)).current;
  useEffect(() => { setI(0); if(tips.length < 2) return; const t = setInterval(() => Animated.timing(a, {toValue: 0, duration: 200, useNativeDriver: true}).start(() => { setI(n => (n + 1) % tips.length); Animated.timing(a, {toValue: 1, duration: 250, useNativeDriver: true}).start(); }), 3200); return () => clearInterval(t); }, [back, many]);
  return <Animated.Text style={{fontFamily: F.sb, fontSize: 13, color: c.mute, textAlign: 'center', marginTop: 18, opacity: a}}>{tips[i % tips.length]}</Animated.Text>;
}
