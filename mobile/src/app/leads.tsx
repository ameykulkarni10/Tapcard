// Leads: search, stats, filters and the list of everyone you've met. Exports to CRMs.
import React, { useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useApp, backupJson } from '../lib/store';
import { CRMS, Contact, RATE, STAGES, crmCsv, dayStart, digits, fmtDate, initials, stageOf, vcard } from '../lib/core';
import { shareFile } from '../lib/files';
import { Btn, Chip, Option, P, Row, Screen, Sheet, tap, useToast } from '../ui/kit';
import { F, useColors } from '../ui/theme';

export default function Leads(){
  const c = useColors(), toast = useToast();
  const contacts = useApp(s => s.contacts);
  const [q, setQ] = useState(''), [rate, setRate] = useState(''), [stage, setStage] = useState(''), [ev, setEv] = useState(''), [exp, setExp] = useState(false);
  const events = useMemo(() => [...new Set(contacts.map(k => k.event).filter(Boolean))] as string[], [contacts]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return contacts.filter(k => (!rate || (rate === 'none' ? !k.rating : k.rating === rate)) && (!stage || stageOf(k) === stage) && (!ev || k.event === ev) &&
      (!t || [k.name, k.org, k.title, k.email, k.tel, k.event, k.note].some(v => (v || '').toLowerCase().includes(t))));
  }, [contacts, q, rate, stage, ev]);
  const week = Date.now() - 7 * 864e5;
  const stats = [[contacts.length, 'Leads', true], [contacts.filter(k => k.rating === 'hot').length, 'Hot'], [contacts.filter(k => k.at >= week).length, 'This week'], [contacts.filter(k => k.at >= dayStart()).length, 'Today']] as const;
  const doExport = async (key: string) => {
    if(!list.length){ toast('No leads to export', true); return; }
    await shareFile('Tappio_' + CRMS[key].label.replace(/[^A-Za-z0-9]+/g, '_') + '.csv', crmCsv(key, list), 'text/csv', 'Export leads');
  };
  return <Screen title="Leads" sub={contacts.length ? `${contacts.length} people you've met` : 'Scan someone to start'} scroll={false}>
    <FlatList data={list} keyExtractor={k => k.id} contentContainerStyle={{padding: 18, paddingBottom: 140, gap: 10}} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<View style={{gap: 12, marginBottom: 4}}>
        <View style={s.stats}>{stats.map(([n, l, dk], i) => <View key={i} style={[s.stat, {backgroundColor: dk ? c.dark : c.surf, borderColor: dk ? c.dark : c.line}]}>
          <Text style={{fontFamily: F.xb, fontSize: 26, color: dk ? '#fff' : (i === 1 ? c.or : c.ink), letterSpacing: -1}}>{n}</Text>
          <Text style={{fontFamily: F.m, fontSize: 12, color: dk ? '#bdbdbb' : c.mute}}>{l}</Text></View>)}</View>
        <TextInput value={q} onChangeText={setQ} placeholder="Search name, company, event, note" placeholderTextColor={c.mute} style={[s.search, {backgroundColor: c.surf, borderColor: c.line, color: c.ink}]} />
        <Row wrap>
          {(['', 'hot', 'warm', 'cold'] as const).map(r => <Chip key={r || 'all'} label={r ? RATE[r][0] : 'All'} color={r ? RATE[r][1] : undefined} on={rate === r} onPress={() => setRate(r)} />)}
        </Row>
        <Row wrap>{STAGES.map(st => <Chip key={st} label={st} on={stage === st} onPress={() => setStage(stage === st ? '' : st)} />)}</Row>
        {events.length > 0 && <Row wrap>{events.map(e => <Chip key={e} label={'# ' + e} on={ev === e} onPress={() => setEv(ev === e ? '' : e)} />)}</Row>}
        <Row><Btn flex label="Export & CRM" onPress={() => setExp(true)} /></Row>
        {!contacts.length && <P mute style={{textAlign: 'center', marginTop: 30}}>No leads yet. Tap the scan button to scan someone's card or badge.</P>}
      </View>}
      renderItem={({ item }) => <LeadRow k={item} />} />
    <Sheet open={exp} onClose={() => setExp(false)} title="Export leads">
      <P mute style={{marginBottom: 12}}>{list.length} {list.length === 1 ? 'lead' : 'leads'} (your current filter). Pick where they're going:</P>
      {Object.entries(CRMS).map(([k, v]) => <Option key={k} title={v.label} sub={v.sub} badge={v.label.slice(0, 2)} badgeColor={v.col} onPress={() => doExport(k)} />)}
      <Option title="Phone contacts (vCard)" sub="One file with everyone, opens in Contacts" badge="VC" onPress={() => list.length ? shareFile('Tappio_contacts.vcf', list.map(vcard).join('\r\n'), 'text/vcard') : toast('No leads to export', true)} />
      <Option title="Full backup" sub="Everything, to move to another phone or the web app" badge="⤓" onPress={() => shareFile('Tappio_backup_' + new Date().toISOString().slice(0, 10) + '.json', backupJson(), 'application/json')} />
    </Sheet>
  </Screen>;
}

function LeadRow({ k }: { k: Contact }){
  const c = useColors();
  const r = k.rating ? RATE[k.rating] : null;
  const act = (url: string) => { tap(); Linking.openURL(url).catch(() => {}); };
  return <Pressable onPress={() => { tap(); router.navigate({pathname: '/lead/[id]', params: {id: k.id}}); }} style={({ pressed }) => [s.item, {backgroundColor: c.surf, borderColor: c.line, transform: [{scale: pressed ? .985 : 1}]}]}>
    <Row>
      <View style={[s.mono, {backgroundColor: c.dark}]}><Text style={{color: '#fff', fontFamily: F.b}}>{initials(k.name)}</Text></View>
      <View style={{flex: 1}}>
        <Text style={{fontFamily: F.b, fontSize: 16, color: c.ink}} numberOfLines={1}>{k.name || k.email || 'Contact'}</Text>
        <Text style={{fontFamily: F.r, fontSize: 13, color: c.mute}} numberOfLines={1}>{[k.title, k.org].filter(Boolean).join(' · ') || ' '}</Text>
      </View>
      {r && <View style={[s.pill, {backgroundColor: r[1]}]}><Text style={{color: k.rating === 'warm' ? '#111' : '#fff', fontFamily: F.b, fontSize: 12}}>{r[0]}</Text></View>}
    </Row>
    <Row style={{marginTop: 8}}>
      <Text style={{flex: 1, fontFamily: F.m, fontSize: 12, color: c.mute}} numberOfLines={1}>{stageOf(k)} · {fmtDate(k.at)}{k.event ? ' · ' + k.event : ''}</Text>
      {!!k.tel && <Small label="Call" onPress={() => act('tel:' + k.tel!.replace(/[^\d+]/g, ''))} />}
      {!!(k.wa || k.tel) && <Small label="WhatsApp" onPress={() => act('https://wa.me/' + digits(k.wa || k.tel))} />}
      {!!k.email && <Small label="Email" onPress={() => act('mailto:' + k.email)} />}
    </Row>
    {!!k.note && <Text style={{marginTop: 6, fontFamily: F.r, fontSize: 13, color: c.ink}} numberOfLines={2}>{k.note}</Text>}
  </Pressable>;
}
function Small({ label, onPress }: { label: string; onPress: () => void }){
  const c = useColors();
  return <Pressable onPress={onPress} hitSlop={6} style={({ pressed }) => [s.small, {borderColor: c.line, backgroundColor: pressed ? c.field : 'transparent'}]}><Text style={{fontFamily: F.sb, fontSize: 12, color: c.ink}}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  stats: {flexDirection: 'row', gap: 8},
  stat: {flex: 1, borderWidth: 1, borderRadius: 18, padding: 12},
  search: {height: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 15, fontFamily: F.r},
  item: {borderWidth: 1, borderRadius: 20, padding: 14},
  mono: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  pill: {borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4},
  small: {borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, height: 30, justifyContent: 'center'},
});
