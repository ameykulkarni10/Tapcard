// Event badge scanner: rapid lead capture from badge QR codes and barcodes.
import React, { useRef, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Contact, RATE, initials, parseBadge } from '../lib/core';
import { useApp } from '../lib/store';
import { Btn, Field, Row, Sheet, tap, useToast } from '../ui/kit';
import { EventSheet } from '../ui/EventBar';
import { F, OR } from '../ui/theme';

type Item = { id: string; dup?: boolean };
export default function Badges(){
  useKeepAwake();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const insets = useSafeAreaInsets(), toast = useToast();
  const [perm, ask] = useCameraPermissions();
  const ev = useApp(s => s.event), contacts = useApp(s => s.contacts), addContact = useApp(s => s.addContact), today = useApp(s => s.todayAtEvent());
  const [items, setItems] = useState<Item[]>([]), [torch, setTorch] = useState(false), [editing, setEditing] = useState<string | null>(null);
  const [needEvent, setNeedEvent] = useState(!(ev.on && ev.name) && demo !== '1');
  React.useEffect(() => { if(demo === '1') setItems(useApp.getState().contacts.slice(0, 3).map(k => ({id: k.id}))); }, [demo]);
  const seen = useRef<Record<string, number>>({}), busy = useRef(false);
  const flash = useRef(new Animated.Value(0)).current;
  const g = ev.goal || 0;

  const onScan = ({ data }: { data: string }) => {
    if(busy.current || !data || Date.now() - (seen.current[data] || 0) < 6000) return;
    seen.current[data] = Date.now(); busy.current = true; setTimeout(() => { busy.current = false; }, 900);
    flash.setValue(1); Animated.timing(flash, {toValue: 0, duration: 500, useNativeDriver: true}).start();
    const {p, id} = parseBadge(data);
    const all = useApp.getState().contacts;
    const dup = all.find(c => (id && c.badge === id) || (p.email && c.email && c.email.toLowerCase() === p.email.toLowerCase()));
    if(dup){ tap('error'); toast((dup.name || 'This visitor') + ' is already in your leads'); setItems(l => [{id: dup.id, dup: true}, ...l.filter(x => x.id !== dup.id)]); return; }
    const named = !!(p.name || p.email || p.tel);
    const n = addContact({name: p.name || (id ? 'Badge ' + id.slice(-8) : 'Visitor'), title: p.title || '', org: p.org || '', tel: p.tel || '', email: p.email || '', url: (p as any).url || '',
      badge: id || '', src: 'badge', event: ev.on ? ev.name : '', note: p.country || '', check: !named});
    tap('success');
    setItems(l => [{id: n.id}, ...l]);
    if(!named){ toast('Badge saved. Add the visitor\'s name.'); setEditing(n.id); }
    const t = useApp.getState().todayAtEvent();
    if(g && t === g) toast('Goal reached: ' + g + ' leads today');
  };

  return <View style={[s.wrap, {paddingTop: insets.top + 8}]}>
    <Row style={{paddingHorizontal: 14, marginBottom: 10}}>
      <Pressable accessibilityLabel="Close badge scanner" onPress={() => router.back()} style={s.x}><Text style={{color: '#fff', fontSize: 26, lineHeight: 28}}>×</Text></Pressable>
      <View style={{flex: 1}}>
        <Text style={{color: '#fff', fontFamily: F.b, fontSize: 17}} numberOfLines={1}>{ev.name || 'Badge scanner'}</Text>
        <Text style={{color: '#a8a8a6', fontFamily: F.m, fontSize: 13}}>{g ? `${today} of ${g} today` : `${today} today`}</Text>
      </View>
    </Row>
    {g > 0 && <View style={s.goal}><View style={{width: `${Math.min(100, today / g * 100)}%`, height: '100%', backgroundColor: OR}} /></View>}
    <View style={s.cam}>
      {demo === '1' ? <DemoBadge /> : perm?.granted
        ? <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} onBarcodeScanned={needEvent || editing ? undefined : onScan}
            barcodeScannerSettings={{barcodeTypes: ['qr', 'datamatrix', 'pdf417', 'aztec', 'code128', 'code39', 'code93', 'ean13', 'ean8', 'itf14', 'codabar', 'upc_a', 'upc_e']}} />
        : <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20}}><Text style={{color: '#fff', textAlign: 'center', marginBottom: 12, fontFamily: F.m}}>Allow the camera to scan badges.</Text><Btn label="Allow camera" onPress={ask} /></View>}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {borderWidth: 4, borderColor: OR, borderRadius: 24, opacity: flash}]} />
      <Text style={s.hint}>Point at the QR code or barcode on a visitor's badge</Text>
    </View>
    <FlatList data={items} keyExtractor={i => i.id} contentContainerStyle={{padding: 12, gap: 10, paddingBottom: 20}}
      ListEmptyComponent={<Text style={{color: '#8a8a88', textAlign: 'center', marginTop: 16, fontFamily: F.m}}>Scanned leads appear here. Tap a rating while you talk.</Text>}
      renderItem={({ item }) => { const c = contacts.find(k => k.id === item.id); return c ? <BadgeItem c={c} dup={item.dup} onEdit={() => setEditing(c.id)} onUndo={() => { useApp.getState().removeContact(c.id); setItems(l => l.filter(x => x.id !== c.id)); toast('Removed'); }} /> : null; }} />
    <Row style={{padding: 12, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: '#222'}}>
      <Btn kind="dark" flex label={torch ? 'Torch off' : 'Torch'} onPress={() => setTorch(!torch)} style={{borderColor: '#333'}} />
      <Btn flex label="Done" onPress={() => router.back()} />
    </Row>
    <EventSheet open={needEvent} onClose={() => { setNeedEvent(false); if(!useApp.getState().event.on) router.back(); }} />
    <QuickEdit id={editing} onClose={() => setEditing(null)} />
  </View>;
}

// Store screenshots only: a drawn badge in place of the camera
function DemoBadge(){
  return <View style={{flex: 1, backgroundColor: '#2a2d33', alignItems: 'center', justifyContent: 'center'}}>
    <View style={{width: 4, height: 60, backgroundColor: OR, position: 'absolute', top: 0}} />
    <View style={{width: 170, backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'center', transform: [{rotate: '-4deg'}], marginTop: 30}}>
      <Text style={{fontFamily: F.xb, fontSize: 11, letterSpacing: 2, color: OR}}>GITEX GLOBAL</Text>
      <Text style={{fontFamily: F.xb, fontSize: 18, color: '#111', marginTop: 8}}>KARIM NASSER</Text>
      <Text style={{fontFamily: F.m, fontSize: 11, color: '#555'}}>Falcon Logistics</Text>
      <View style={{marginTop: 10, width: 70, height: 70, backgroundColor: '#111', borderRadius: 4, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 3}}>{Array.from({length: 25}).map((_, i) => <View key={i} style={{width: 8.6, height: 8.6, backgroundColor: (i * 7) % 3 ? '#fff' : '#111'}} />)}</View>
      <Text style={{fontFamily: F.b, fontSize: 9, color: '#fff', backgroundColor: '#111', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 4, marginTop: 10, overflow: 'hidden'}}>VISITOR</Text>
    </View>
  </View>;
}

function BadgeItem({ c, dup, onEdit, onUndo }: { c: Contact; dup?: boolean; onEdit: () => void; onUndo: () => void }){
  const update = useApp(s => s.updateContact);
  const [note, setNote] = useState(c.note || '');
  return <View style={[s.item, dup && {borderColor: '#f59f00'}]}>
    <Row>
      <View style={s.mono}><Text style={{color: '#fff', fontFamily: F.b}}>{initials(c.name)}</Text></View>
      <View style={{flex: 1}}>
        <Text style={{color: '#fff', fontFamily: F.b, fontSize: 16}} numberOfLines={1}>{c.name || 'Unnamed visitor'}</Text>
        <Text style={{color: '#a8a8a6', fontFamily: F.m, fontSize: 13}} numberOfLines={1}>{dup ? 'Already scanned' : [c.title, c.org].filter(Boolean).join(' · ') || (c.check ? 'Check the details' : '')}</Text>
      </View>
    </Row>
    <Row style={{marginTop: 10}}>
      {(Object.keys(RATE) as Array<keyof typeof RATE>).map(k => <Pressable key={k} onPress={() => { tap(); update(c.id, {rating: c.rating === k ? '' : k}); }}
        style={[s.rate, c.rating === k && {backgroundColor: RATE[k][1], borderColor: RATE[k][1]}]}><Text style={{color: c.rating === k && k === 'warm' ? '#111' : '#fff', fontFamily: F.sb}}>{RATE[k][0]}</Text></Pressable>)}
    </Row>
    <Row style={{marginTop: 8}}>
      <TextInput value={note} onChangeText={setNote} onEndEditing={() => update(c.id, {note: note.trim()})} placeholder="Quick note" placeholderTextColor="#777" style={s.note} />
      <Pressable onPress={onEdit} style={s.sm}><Text style={s.smT}>Edit</Text></Pressable>
      {!dup && <Pressable onPress={onUndo} style={s.sm}><Text style={s.smT}>Undo</Text></Pressable>}
    </Row>
  </View>;
}

function QuickEdit({ id, onClose }: { id: string | null; onClose: () => void }){
  const c = useApp(s => s.contacts.find(k => k.id === id)), update = useApp(s => s.updateContact);
  const [d, setD] = useState<Partial<Contact>>({});
  React.useEffect(() => { if(c) setD({name: c.check ? '' : c.name, title: c.title, org: c.org, tel: c.tel, email: c.email}); }, [id]);
  const f = (k: keyof Contact, label: string, extra: any = {}) => <Field label={label} value={(d as any)[k] || ''} onChangeText={v => setD(o => ({...o, [k]: v}))} {...extra} />;
  return <Sheet open={!!id} onClose={onClose} title="Visitor details">
    {f('name', 'Name', {autoFocus: true})}{f('title', 'Job title')}{f('org', 'Company')}{f('tel', 'Phone', {keyboardType: 'phone-pad'})}{f('email', 'Email', {keyboardType: 'email-address', autoCapitalize: 'none'})}
    <Btn label="Save" onPress={() => { if(id) update(id, {...d, name: d.name || c?.name, check: false}); onClose(); }} />
  </Sheet>;
}

const s = StyleSheet.create({
  wrap: {flex: 1, backgroundColor: '#0c0c0d'},
  x: {width: 42, height: 42, borderRadius: 21, backgroundColor: '#ffffff1a', alignItems: 'center', justifyContent: 'center'},
  goal: {height: 5, marginHorizontal: 14, marginBottom: 10, borderRadius: 3, backgroundColor: '#ffffff22', overflow: 'hidden'},
  cam: {height: '38%', marginHorizontal: 12, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000'},
  hint: {position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', color: '#fff', fontFamily: F.sb, fontSize: 13, textShadowColor: '#000', textShadowRadius: 6},
  item: {backgroundColor: '#1b1b1d', borderWidth: 1, borderColor: '#2c2c2f', borderRadius: 18, padding: 12},
  mono: {width: 40, height: 40, borderRadius: 20, backgroundColor: OR, alignItems: 'center', justifyContent: 'center'},
  rate: {flex: 1, height: 40, borderRadius: 12, borderWidth: 1, borderColor: '#333', backgroundColor: '#262629', alignItems: 'center', justifyContent: 'center'},
  note: {flex: 1, height: 40, borderRadius: 12, borderWidth: 1, borderColor: '#333', backgroundColor: '#111', color: '#fff', paddingHorizontal: 12, fontFamily: F.r},
  sm: {height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: '#333', justifyContent: 'center'},
  smT: {color: '#d0d0ce', fontFamily: F.sb, fontSize: 13},
});
