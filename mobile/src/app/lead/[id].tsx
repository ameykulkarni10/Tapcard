// One lead: rating, stage, note, follow-ups and its full history.
import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../lib/store';
import { Contact, RATE, SRC, STAGES, digits, fillTemplate, fmtDate, fmtWhen, initials, reminderIcs, stageOf, vcard } from '../../lib/core';
import { shareFile, safeName } from '../../lib/files';
import { Btn, Chip, Field, Label, Option, P, Row, Sheet, tap, useToast } from '../../ui/kit';
import { F, useColors } from '../../ui/theme';
import { ScrollView } from 'react-native';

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
      <Row style={{gap: 14}}>
        <View style={[s.mono, {backgroundColor: c.dark}]}><Text style={{color: '#fff', fontFamily: F.b, fontSize: 20}}>{initials(k.name)}</Text></View>
        <View style={{flex: 1}}>
          <Text style={{fontFamily: F.xb, fontSize: 26, letterSpacing: -1, color: c.ink}}>{k.name || 'Contact'}</Text>
          <Text style={{fontFamily: F.m, fontSize: 14, color: c.mute}}>{[k.title, k.org].filter(Boolean).join(' · ')}</Text>
        </View>
      </Row>
      <Row wrap style={{marginTop: 16}}>
        {!!k.tel && <Btn small kind="sec" label="Call" onPress={() => open('tel:' + k.tel!.replace(/[^\d+]/g, ''))} />}
        {!!(k.wa || k.tel) && <Btn small kind="sec" label="WhatsApp" onPress={() => open('https://wa.me/' + digits(k.wa || k.tel))} />}
        {!!k.email && <Btn small kind="sec" label="Email" onPress={() => open('mailto:' + k.email)} />}
        <Btn small kind="sec" label="Save to phone" onPress={() => shareFile(safeName(k.name) + '.vcf', vcard(k), 'text/vcard', 'Save contact')} />
      </Row>
      <Btn label="Follow up" onPress={() => setFu(true)} style={{marginTop: 12}} />

      <Label>Rating</Label>
      <Row>{(Object.keys(RATE) as Array<keyof typeof RATE>).map(r => <Chip key={r} label={RATE[r][0]} color={RATE[r][1]} on={k.rating === r} onPress={() => update(k.id, {rating: k.rating === r ? '' : r})} />)}</Row>
      <Label>Stage</Label>
      <Row wrap>{STAGES.map(st => <Chip key={st} label={st} on={stageOf(k) === st} onPress={() => update(k.id, {stage: st})} />)}</Row>
      <Label>Note</Label>
      <TextInput value={note} onChangeText={setNote} onEndEditing={() => note.trim() !== (k.note || '') && update(k.id, {note: note.trim()})} multiline placeholder="What did you talk about?" placeholderTextColor={c.mute}
        style={[s.note, {backgroundColor: c.field, borderColor: c.line, color: c.ink}]} />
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
  mono: {width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center'},
  note: {minHeight: 90, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 15, fontFamily: F.r, textAlignVertical: 'top'},
  add: {flex: 1, height: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 14, fontFamily: F.r},
  line: {position: 'absolute', left: 15, top: 10, bottom: 10, width: 2},
  dot: {width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  tpl: {borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10},
});
