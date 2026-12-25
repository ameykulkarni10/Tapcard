// Home: the card (drag to tilt, tap to flip to its QR), quick actions and today's activity.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../lib/store';
import { cardLink, dayStart, hasProfile, vcard } from '../lib/core';
import { shareFile, safeName, shareText } from '../lib/files';
import { Btn, Chip, H, P, Panel, Row, Screen, tap, useToast } from '../ui/kit';
import { FlipCard } from '../ui/CardView';
import { CardsView } from '../ui/CardsView';
import { MeetBanner } from '../ui/MeetBanner';
import { F, useColors } from '../ui/theme';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const ICON = {
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2',
  contact: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 8v6M16 11h6',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
};

export default function Home(){
  const c = useColors(), toast = useToast();
  const cards = useApp(s => s.cards), active = useApp(s => s.active), setActive = useApp(s => s.setActive), contacts = useApp(s => s.contacts), ev = useApp(s => s.event);
  const p = cards[active] || cards[0];
  const [back, setBack] = useState(false), [flipSig, setFlipSig] = useState(0), [tab, setTab] = useState<'me' | 'cards'>('me');
  const first = (p.name || '').split(' ')[0];
  const today = contacts.filter(k => k.at >= dayStart()).length, hot = contacts.filter(k => k.rating === 'hot').length;
  const due = contacts.filter(k => k.remindAt && k.remindAt <= Date.now() + 864e5 && !(k.followedAt && k.followedAt >= (k.remindSet || 0))).length;
  const need = () => { if(hasProfile(p)) return true; toast('Add your details first'); router.navigate('/edit'); return false; };
  const actions: [keyof typeof ICON, string, () => void][] = [
    ['share', 'Share link', () => need() && shareText((p.name ? p.name + (p.title ? ', ' + p.title : '') + '\n' : '') + cardLink(p), 'My card')],
    ['qr', back ? 'Show card' : 'Show QR', () => setFlipSig(n => n + 1)],
    ['contact', 'Contact file', () => need() && shareFile(safeName(p.name) + '.vcf', vcard(p), 'text/vcard', 'Save contact')],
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
    {cards.length > 1 && <Row wrap style={{marginBottom: 14}}>{cards.map((k, i) => <Chip key={k.id} label={k.label || 'Card ' + (i + 1)} on={i === active} onPress={() => setActive(i)} />)}</Row>}

    <FlipCard key={p.id} p={p} onFlip={setBack} flipSignal={flipSig} />
    <Text style={{fontFamily: F.m, fontSize: 12, color: c.mute, textAlign: 'center', marginTop: 16}}>{back ? 'Let them scan this. No app needed.' : 'Tap to flip · drag to tilt'}</Text>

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
  acts: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 22},
  seg: {flexDirection: 'row', alignSelf: 'center', borderWidth: 1, borderRadius: 999, padding: 4, marginBottom: 18},
  segB: {paddingHorizontal: 22, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center'},
  act: {alignItems: 'center', flex: 1},
  actI: {width: 58, height: 58, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  today: {borderRadius: 24, padding: 18, marginTop: 22},
});
