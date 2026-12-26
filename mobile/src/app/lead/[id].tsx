// One lead: rating, stage, note, follow-ups and its full history.
import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../lib/store';
import { VoiceNote } from '../../ui/VoiceNote';
import { MeetBanner } from '../../ui/MeetBanner';
import { Contact, Meeting, fmtDur, FUN, RATE, SRC, STAGES, digits, fillTemplate, fmtDate, fmtWhen, href, http, leadCard, leadStyle, reminderIcs, stageOf, vcard } from '../../lib/core';
import Svg, { Path } from 'react-native-svg';
import { CardFace } from '../../ui/CardView';
import { shareFile, safeName } from '../../lib/files';
import { Btn, Chip, Field, Label, Option, P, Row, Sheet, tap, useToast } from '../../ui/kit';
import { F, useColors } from '../../ui/theme';
import { ScrollView } from 'react-native';

const PATH: Record<string, string> = {
  tel: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
  email: 'M3 5h18v14H3zM3 7l9 6 9-6', url: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  li: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', chat: 'M21 12a8.5 8.5 0 0 1-12.3 7.6L3 21l1.4-5.4A8.5 8.5 0 1 1 21 12z',
};
function Round({ icon, label, onPress, disabled }: { icon: string; label: string; onPress: () => void; disabled?: boolean }){
  const c = useColors();
  return <Pressable accessibilityLabel={label} disabled={disabled} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.round, {backgroundColor: c.surf, borderColor: c.line, opacity: disabled ? .4 : 1, transform: [{scale: pressed ? .9 : 1}]}]}>
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={icon} /></Svg>
  </Pressable>;
}
const ICON: Record<string, string> = {add: '+', rate: '★', stage: '→', note: '✎', event: '#', voice: '●', meet: '◉', follow: '✓', remind: '⏰'};
function history(c: Contact){
  const ev = [...(c.log || [])];
  if(!ev.some(e => e.k === 'add')) ev.push({at: c.at, k: 'add', t: (SRC[c.src || 'manual'] || 'Added') + (c.event ? ' at ' + c.event : '')});
  return ev.sort((a, b) => b.at - a.at);
}

export default function Lead(){
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors(), insets = useSafeAreaInsets(), toast = useToast();
  const k = useApp(s => s.contacts.find(x => x.id === id));
  const update = useApp(s => s.updateContact), remove = useApp(s => s.removeContact), addHistory = useApp(s => s.addHistory);
  const templates = useApp(s => s.templates), me = useApp(s => s.cards[s.active]);
  const [meet, setMeet] = useState<Meeting | null>(null);
  const [note, setNote] = useState(k?.note || ''), [entry, setEntry] = useState(''), [fu, setFu] = useState(false), [edit, setEdit] = useState(false);
  if(!k) return <View style={{flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center'}}><P mute>This lead was deleted.</P><Btn label="Back" onPress={() => router.back()} style={{marginTop: 12}} /></View>;
  const open = (url: string) => { tap(); Linking.openURL(url).catch(() => toast('No app can open that', true)); };
  const remind = async (days: number) => {
    const when = new Date(); when.setDate(when.getDate() + days); when.setHours(9, 0, 0, 0);
    update(k.id, {remindAt: when.getTime(), remindSet: Date.now()});
    await shareFile('Follow_up_' + safeName(k.name) + '.ics', reminderIcs(k, when), 'text/calendar', 'Add follow-up to calendar').catch(() => {});
  };
  const sendTpl = (text: string, via: 'wa' | 'email' | 'sms') => {
    const body = fillTemplate(text, k, me);
    update(k.id, {followedAt: Date.now(), stage: stageOf(k) === 'New' ? 'Contacted' : k.stage});
    setFu(false);
    if(via === 'wa') open('https://wa.me/' + digits(k.wa || k.tel) + '?text=' + encodeURIComponent(body));
    else if(via === 'email') open('mailto:' + (k.email || '') + '?subject=' + encodeURIComponent('Great meeting you' + (k.event ? ' at ' + k.event : '')) + '&body=' + encodeURIComponent(body));
    else open('sms:' + (k.tel || '') + '?body=' + encodeURIComponent(body));
  };
  const h = history(k);
  return <View style={{flex: 1, backgroundColor: c.bg}}>
    <ScrollView contentContainerStyle={{padding: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 40}} keyboardShouldPersistTaps="handled">
      <Row style={{marginBottom: 14}}>
        <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={[s.back, {backgroundColor: c.surf, borderColor: c.line}]}><Text style={{fontSize: 22, color: c.ink}}>‹</Text></Pressable>
        <View style={{flex: 1}} />
        <Btn small kind="sec" label="Edit" onPress={() => setEdit(true)} />
      </Row>
      <CardFace p={leadCard(k)} />
      <Row style={{justifyContent: 'center', gap: 6, marginTop: 12}}>
        {Object.keys(FUN).filter(x => FUN[x].layout !== 'classic').filter((x, i) => i % 3 === 0 || x === leadStyle(k)).slice(0, 14).map(id => <Pressable key={id} accessibilityLabel={'Card style ' + FUN[id].label} onPress={() => { tap(); update(k.id, {style: id}); }}
          style={{width: 18, height: 18, borderRadius: 9, backgroundColor: FUN[id].bg, borderWidth: 2, borderColor: leadStyle(k) === id ? c.ink : 'transparent'}} />)}
      </Row>
      <Row style={{marginTop: 18, alignItems: 'flex-end'}}>
        <View style={{flex: 1}}>
          <Text style={{fontFamily: F.xb, fontSize: 28, letterSpacing: -1.1, color: c.ink}}>{k.name || 'Contact'}</Text>
          <Text style={{fontFamily: F.m, fontSize: 14, color: c.mute}}>{[k.title, k.org].filter(Boolean).join(' · ')}</Text>
        </View>
        <Row style={{gap: 6, marginBottom: 4}}><View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: c.ok}} /><Text style={{fontFamily: F.sb, fontSize: 13, color: c.ink}}>Saved</Text></Row>
      </Row>
      <View style={[s.stats, {backgroundColor: c.surf, borderColor: c.line}]}>
        {[[fmtDate(k.at), 'First met'], [String((k.meetings || []).filter(m => m.kind !== 'all').length + 1) + '×', 'Times met'], [k.event || '—', 'Where']].map(([v, l], i) =>
          <View key={l} style={{flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line, paddingHorizontal: 4}}>
            <Text numberOfLines={1} style={{fontFamily: F.xb, fontSize: 16, color: c.ink}}>{v}</Text>
            <Text style={{fontFamily: F.m, fontSize: 12, color: c.mute, marginTop: 2}}>{l}</Text>
          </View>)}
      </View>
      <Row style={{marginTop: 14}}>
        <Pressable disabled={!k.tel} onPress={() => open('tel:' + (k.tel || '').replace(/[^\d+]/g, ''))} style={({ pressed }) => [s.call, {backgroundColor: c.ink, opacity: k.tel ? 1 : .4, transform: [{scale: pressed ? .97 : 1}]}]}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c.bg} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d={PATH.tel} /></Svg>
          <Text style={{fontFamily: F.b, fontSize: 16, color: c.bg}} numberOfLines={1}>Call {(k.name || '').split(' ')[0]}</Text>
        </Pressable>
        <Round icon={PATH.chat} label="WhatsApp" disabled={!(k.wa || k.tel)} onPress={() => open('https://wa.me/' + digits(k.wa || k.tel))} />
        <Round icon={PATH.email} label="Email" disabled={!k.email} onPress={() => open('mailto:' + k.email)} />
      </Row>
      <View style={[s.rows, {backgroundColor: c.surf, borderColor: c.line}]}>
        {([['tel', 'Mobile', k.tel, '#ffe08a', () => open('tel:' + (k.tel || '').replace(/[^\d+]/g, ''))], ['email', 'Email', k.email, '#cfe0ff', () => open('mailto:' + k.email)], ['url', 'Website', k.url, '#cdeedd', () => k.url && open(http(k.url))], ['li', 'LinkedIn', k.li, '#d6e4f7', () => k.li && open(href.li(k.li))]] as const)
          .filter(r => r[2]).map(([ic, l, v, bg, fn], i) => <Pressable key={l} onPress={() => { tap(); fn(); }} style={({ pressed }) => [s.crow, {borderTopWidth: i ? 1 : 0, borderTopColor: c.line, backgroundColor: pressed ? c.field : 'transparent'}]}>
            <View style={[s.cic, {backgroundColor: bg}]}><Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d={PATH[ic]} /></Svg></View>
            <View style={{flex: 1}}><Text style={{fontFamily: F.r, fontSize: 12, color: c.mute}}>{l}</Text><Text numberOfLines={1} style={{fontFamily: F.sb, fontSize: 15, color: c.ink}}>{v}</Text></View>
            <Text style={{fontSize: 18, color: c.mute}}>›</Text>
          </Pressable>)}
      </View>
      <Row style={{marginTop: 12}}>
        <Btn flex label="Follow up" onPress={() => setFu(true)} />
        <Btn flex kind="sec" label="Save to phone" onPress={() => shareFile(safeName(k.name) + '.vcf', vcard(k), 'text/vcard', 'Save contact')} />
      </Row>

      <MeetBanner id={k.id} style={{marginTop: 12}} />
      {(k.meetings || []).length > 0 && <>
        <Label>Meetings</Label>
        {[...(k.meetings || [])].reverse().map(m => <Pressable key={m.id} onPress={() => setMeet(m)} style={({ pressed }) => [s.tpl, {borderColor: c.line, backgroundColor: pressed ? c.field : c.surf}]}>
          <Row><Text style={{flex: 1, fontFamily: F.b, fontSize: 15, color: c.ink}}>{fmtWhen(m.at)}</Text><Text style={{fontFamily: F.m, fontSize: 13, color: c.mute}}>{m.dur ? fmtDur(m.dur) : ''}</Text></Row>
          <Text numberOfLines={2} style={{fontFamily: F.r, fontSize: 14, color: c.mute, marginTop: 4}}>{m.summary?.summary || m.text || 'No transcript'}</Text>
        </Pressable>)}
      </>}
      <Label>Rating</Label>
      <Row>{(Object.keys(RATE) as Array<keyof typeof RATE>).map(r => <Chip key={r} label={RATE[r][0]} color={RATE[r][1]} on={k.rating === r} onPress={() => update(k.id, {rating: k.rating === r ? '' : r})} />)}</Row>
      <Label>Stage</Label>
      <Row wrap>{STAGES.map(st => <Chip key={st} label={st} on={stageOf(k) === st} onPress={() => update(k.id, {stage: st})} />)}</Row>
      <Label>Note</Label>
      <TextInput value={note} onChangeText={setNote} onEndEditing={() => note.trim() !== (k.note || '') && update(k.id, {note: note.trim()})} multiline placeholder="What did you talk about?" placeholderTextColor={c.mute}
        style={[s.note, {backgroundColor: c.field, borderColor: c.line, color: c.ink}]} />
      {Platform.OS !== 'web' && <><Label>Voice note</Label><VoiceNote k={k} /></>}
      <Label>Remind me to follow up</Label>
      <Row wrap>{[[1, 'Tomorrow'], [3, 'In 3 days'], [7, 'Next week'], [14, 'In 2 weeks']].map(([d, l]) => <Chip key={d} label={l as string} onPress={() => remind(d as number)} />)}</Row>
      {!!k.remindAt && k.remindAt > Date.now() && <P style={{color: c.or, fontFamily: F.b, marginTop: 8}}>Next: follow up {fmtDate(k.remindAt)}</P>}

      <Label>History</Label>
      <View style={{flexDirection: 'row', gap: 8, marginBottom: 10}}>
        <TextInput value={entry} onChangeText={setEntry} placeholder="Add to history, e.g. called, sent brochure" placeholderTextColor={c.mute} style={[s.add, {backgroundColor: c.field, borderColor: c.line, color: c.ink}]} />
        <Btn small label="Add" onPress={() => { if(entry.trim()){ addHistory(k.id, entry.trim()); setEntry(''); } }} />
      </View>
      <View>
        <View style={[s.line, {backgroundColor: c.line}]} />
        {h.map((e, i) => <Row key={i} style={{gap: 12, paddingVertical: 8, alignItems: 'flex-start'}}>
          <View style={[s.dot, {backgroundColor: e.k === 'add' ? c.dark : e.k === 'follow' ? c.ok : c.surf, borderColor: e.k === 'rate' || e.k === 'meet' ? c.or : e.k === 'add' ? c.dark : e.k === 'follow' ? c.ok : c.line}]}>
            <Text style={{fontFamily: F.xb, fontSize: 13, color: e.k === 'add' || e.k === 'follow' ? '#fff' : e.k === 'rate' ? c.or : c.mute}}>{ICON[e.k] || '•'}</Text>
          </View>
          <View style={{flex: 1, paddingTop: 5}}>
            <Text style={{fontFamily: F.r, fontSize: 15, color: c.ink}}>{e.t}</Text>
            <Text style={{fontFamily: F.r, fontSize: 12, color: c.mute, marginTop: 2}}>{fmtWhen(e.at)}</Text>
          </View>
        </Row>)}
      </View>
      <Btn kind="danger" label="Delete lead" style={{marginTop: 24}} onPress={() => Alert.alert('Delete ' + (k.name || 'this lead') + '?', 'This can\'t be undone.', [{text: 'Cancel', style: 'cancel'}, {text: 'Delete', style: 'destructive', onPress: () => { remove(k.id); router.back(); }}])} />
    </ScrollView>

    <Sheet open={fu} onClose={() => setFu(false)} title="Follow up">
      <P mute style={{marginBottom: 12}}>Pick a message. It opens ready to send, with your card link.</P>
      {templates.map(t => <View key={t.id} style={[s.tpl, {borderColor: c.line}]}>
        <Text style={{fontFamily: F.b, fontSize: 15, color: c.ink, marginBottom: 4}}>{t.name}</Text>
        <Text style={{fontFamily: F.r, fontSize: 13, color: c.mute}} numberOfLines={3}>{fillTemplate(t.text, k, me)}</Text>
        <Row style={{marginTop: 10}}>
          {!!(k.wa || k.tel) && <Btn small flex label="WhatsApp" onPress={() => sendTpl(t.text, 'wa')} />}
          {!!k.email && <Btn small flex kind="sec" label="Email" onPress={() => sendTpl(t.text, 'email')} />}
          {!!k.tel && <Btn small flex kind="sec" label="SMS" onPress={() => sendTpl(t.text, 'sms')} />}
        </Row>
      </View>)}
      {!k.tel && !k.email && <P mute>This lead has no phone or email yet. Add one with Edit.</P>}
    </Sheet>
    <EditLead k={k} open={edit} onClose={() => setEdit(false)} />
    <Sheet open={!!meet} onClose={() => setMeet(null)} title="Meeting summary">
      {meet && <>
        <P mute style={{marginBottom: 10}}>{fmtWhen(meet.at)}{meet.dur ? ' · ' + fmtDur(meet.dur) : ''}</P>
        {meet.summary ? <>
          <P>{meet.summary.summary}</P>
          {meet.summary.points.length > 0 && <><Label>Key points</Label>{meet.summary.points.map((x, i) => <P key={i} style={{marginBottom: 6}}>•  {x}</P>)}</>}
          {meet.summary.actions.length > 0 && <><Label>Action items</Label>{meet.summary.actions.map((x, i) => <P key={i} style={{marginBottom: 6}}>☐  {x}</P>)}</>}
        </> : null}
        {!!meet.text && <><Label>Transcript</Label><P mute>{meet.text}</P></>}
        <Row style={{marginTop: 16}}>
          {!!meet.summary && <Btn flex label="Send recap" onPress={() => { const t = meet.summary!.followup || ''; update(k.id, {followedAt: Date.now()}); setMeet(null); digits(k.wa || k.tel) ? open('https://wa.me/' + digits(k.wa || k.tel) + '?text=' + encodeURIComponent(t)) : k.email ? open('mailto:' + k.email + '?body=' + encodeURIComponent(t)) : toast('This lead has no phone or email', true); }} />}
          <Btn flex kind="danger" label="Delete" onPress={() => { update(k.id, {meetings: (k.meetings || []).filter(x => x.id !== meet.id)}); setMeet(null); }} />
        </Row>
      </>}
    </Sheet>
  </View>;
}

function EditLead({ k, open, onClose }: { k: Contact; open: boolean; onClose: () => void }){
  const update = useApp(s => s.updateContact);
  const [d, setD] = useState<Partial<Contact>>(k);
  React.useEffect(() => { if(open) setD(k); }, [open]);
  const f = (key: keyof Contact, label: string, extra: any = {}) => <Field label={label} value={(d as any)[key] || ''} onChangeText={v => setD(o => ({...o, [key]: v}))} {...extra} />;
  return <Sheet open={open} onClose={onClose} title="Edit lead">
    {f('name', 'Name')}{f('title', 'Job title')}{f('org', 'Company')}{f('tel', 'Phone', {keyboardType: 'phone-pad'})}{f('wa', 'WhatsApp', {keyboardType: 'phone-pad'})}
    {f('email', 'Email', {keyboardType: 'email-address', autoCapitalize: 'none'})}{f('url', 'Website', {autoCapitalize: 'none'})}{f('li', 'LinkedIn', {autoCapitalize: 'none'})}{f('event', 'Where you met')}
    <Btn label="Save" onPress={() => { update(k.id, {...d, check: false}); onClose(); }} />
  </Sheet>;
}

const s = StyleSheet.create({
  back: {width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  stats: {flexDirection: 'row', borderWidth: 1, borderRadius: 18, paddingVertical: 12, marginTop: 14},
  call: {flex: 1, height: 52, borderRadius: 26, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16},
  round: {width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  rows: {borderWidth: 1, borderRadius: 18, marginTop: 14, overflow: 'hidden'},
  crow: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11},
  cic: {width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center'},
  note: {minHeight: 90, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 15, fontFamily: F.r, textAlignVertical: 'top'},
  add: {flex: 1, height: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 14, fontFamily: F.r},
  line: {position: 'absolute', left: 15, top: 10, bottom: 10, width: 2},
  dot: {width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  tpl: {borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10},
});
