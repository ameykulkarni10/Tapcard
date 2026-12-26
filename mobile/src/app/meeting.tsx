// Instant meeting: pick who you're with, talk, watch the live transcript, then get an on-phone summary saved to the lead.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { Contact, Meeting, RATE, Summary, digits, fmtDur, initials, stageOf, uid } from '../lib/core';
import { localSummary, summaryText } from '../lib/summary';
import { useApp } from '../lib/store';
import { Btn, Chip, Field, Label, P, Row, tap, useToast } from '../ui/kit';
import { F, OR, useColors } from '../ui/theme';

export const LANGS: [string, string][] = [['en-US', 'English'], ['ar-AE', 'العربية'], ['en-GB', 'English (UK)'], ['hi-IN', 'हिन्दी'], ['fr-FR', 'Français'], ['ru-RU', 'Русский']];
const ERR: Record<string, string> = {
  'not-allowed': 'Microphone or speech permission was denied. Allow it in your phone settings.',
  'service-not-allowed': 'Speech recognition is off on this phone. Check that the Google app or speech services are installed.',
  'network': 'Live transcript needs an internet connection on this phone. Retrying…',
  'language-not-supported': 'This language isn\'t available for live transcript on this phone.',
  'audio-capture': 'Another app is using the microphone.',
  'busy': 'Speech recognition is busy. Retrying…',
};
const MIC = 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v4';

export default function MeetingScreen(){
  useKeepAwake();
  const { id, demo } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const c = useColors(), insets = useSafeAreaInsets(), toast = useToast();
  const contacts = useApp(s => s.contacts), prefs = useApp(s => s.prefs), setPrefs = useApp(s => s.setPrefs), me = useApp(s => s.cards[s.active]);
  const update = useApp(s => s.updateContact), addContact = useApp(s => s.addContact), ev = useApp(s => s.event);
  const [who, setWho] = useState<string | null>(id || null), [q, setQ] = useState('');
  const [phase, setPhase] = useState<'setup' | 'rec' | 'done'>('setup');
  const [paused, setPaused] = useState(false), [secs, setSecs] = useState(0), [interim, setInterim] = useState(''), [parts, setParts] = useState<string[]>([]), [err, setErr] = useState('');
  const [text, setText] = useState(''), [sum, setSum] = useState<Summary | null>(null), [newName, setNewName] = useState(''), [newOrg, setNewOrg] = useState('');
  const level = useRef(new Animated.Value(0)).current, pulse = useRef(new Animated.Value(0)).current;
  const live = useRef(false), fails = useRef(0), scroller = useRef<any>(null);
  const lang = prefs.lang || 'en-US';
  const contact = contacts.find(k => k.id === who) || null;

  // Store screenshots only: opened with ?demo=1, shows a sample summary
  useEffect(() => {
    if(demo !== '1') return;
    const k = contacts[0];
    const t = ['We are planning a medical conference in March for around 800 delegates', 'We need three halls and catering for two days', 'Our budget is about AED 450,000 and it needs board approval', 'I will send you a proposal by Tuesday', 'Please share the floor plans and the catering menu', 'We would like to confirm before the end of the month'].join('\n');
    if(k) setWho(k.id); setSecs(426); setText(t); setSum(localSummary(t, k || null, 426, me?.name)); setPhase('done');
  }, [demo]);
  // timer + pulse
  useEffect(() => { if(phase !== 'rec' || paused) return; const t = setInterval(() => setSecs(s => s + 1), 1000); return () => clearInterval(t); }, [phase, paused]);
  useEffect(() => { const l = Animated.loop(Animated.timing(pulse, {toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true})); if(phase === 'rec' && !paused) l.start(); else { l.stop(); pulse.setValue(0); } return () => l.stop(); }, [phase, paused]);
  useEffect(() => () => { live.current = false; try{ ExpoSpeechRecognitionModule.abort(); }catch(e){} }, []);

  // Android: use Google's speech service when it's installed (some phones default to one that can't do live
  // transcripts), and fall back to the next service if one refuses. Continuous listening needs Android 13+.
  const svc = useRef<string | undefined>(undefined), tried = useRef<string[]>([]);
  const [svcName, setSvcName] = useState('');
  const pickService = () => {
    if(Platform.OS !== 'android') return undefined;
    let list: string[] = [];
    try{ list = ExpoSpeechRecognitionModule.getSpeechRecognitionServices() || []; }catch(e){}
    const pref = ['com.google.android.googlequicksearchbox', 'com.google.android.as', 'com.google.android.tts'];
    return [...pref.filter(x => list.includes(x)), ...list.filter(x => !pref.includes(x))].find(x => !tried.current.includes(x));
  };
  const nameOf = (pkg?: string) => !pkg ? 'phone default' : pkg.includes('googlequicksearchbox') ? 'Google' : pkg === 'com.google.android.as' ? 'Google on-device' : pkg.includes('samsung') ? 'Samsung' : pkg.split('.').slice(-2).join('.');
  const continuous = Platform.OS !== 'android' || Number(Platform.Version) >= 33;
  const listen = () => {
    try{
      ExpoSpeechRecognitionModule.start({lang, interimResults: true, continuous, maxAlternatives: 1,
        volumeChangeEventOptions: {enabled: true, intervalMillis: 120},
        ...(Platform.OS === 'ios' ? {addsPunctuation: true} : {}),
        ...(svc.current ? {androidRecognitionServicePackage: svc.current} : {})});
    }catch(e: any){ setErr('Live transcript couldn\'t start: ' + (e?.message || 'unknown error')); }
  };
  const nextService = () => {
    if(Platform.OS !== 'android') return false;
    if(svc.current) tried.current.push(svc.current);
    const n = pickService(); if(!n) return false;
    svc.current = n; setSvcName(nameOf(n)); return true;
  };
  useSpeechRecognitionEvent('result', e => {
    fails.current = 0; setErr('');
    const t = e.results[0]?.transcript?.trim() || '';
    if(e.isFinal){ if(t) setParts(p => [...p, t]); setInterim(''); } else setInterim(t);
    setTimeout(() => scroller.current?.scrollToEnd({animated: true}), 50);
  });
  useSpeechRecognitionEvent('volumechange', e => { Animated.timing(level, {toValue: Math.max(0, Math.min(1, (e.value + 1) / 10)), duration: 110, useNativeDriver: true}).start(); });
  useSpeechRecognitionEvent('start', () => { setErr(''); });
  useSpeechRecognitionEvent('error', e => {
    if(e.error === 'no-speech' || e.error === 'aborted' || e.error === 'speech-timeout') return;
    fails.current++;
    // This service refused: try the next one on the phone
    if(['service-not-allowed', 'language-not-supported', 'client', 'busy', 'too-many-requests'].includes(e.error) && fails.current < 6 && nextService()){ setErr('Switching to ' + nameOf(svc.current) + ' speech…'); return; }
    setErr((ERR[e.error] || 'Live transcript error') + ' (' + e.error + (e.message ? ': ' + e.message : '') + ')');
    if(['not-allowed', 'service-not-allowed', 'language-not-supported'].includes(e.error) || fails.current > 8) live.current = false;
  });
  // The recogniser stops after pauses on some phones: start it again while the meeting is running
  useSpeechRecognitionEvent('end', () => { if(live.current) setTimeout(() => live.current && listen(), Math.min(250 * 2 ** fails.current, 5000)); });

  const start = async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if(!perm.granted){ toast('Allow the microphone to record the meeting', true); return; }
    tried.current = []; svc.current = pickService(); setSvcName(nameOf(svc.current));
    let avail = true; try{ avail = ExpoSpeechRecognitionModule.isRecognitionAvailable(); }catch(e){}
    tap('medium'); setPhase('rec'); setSecs(0); setParts([]); setInterim(''); fails.current = 0; live.current = true;
    setErr(avail ? '' : Platform.OS === 'android' ? 'Speech recognition isn\'t available. Install or enable the Google app and "Speech Recognition & Synthesis" from Google Play, then try again. You can still type notes at the end.' : 'Speech recognition isn\'t available. Turn on Siri & Dictation in Settings.');
    listen();
  };
  const togglePause = () => {
    tap();
    if(paused){ live.current = true; listen(); setPaused(false); }
    else { live.current = false; try{ ExpoSpeechRecognitionModule.stop(); }catch(e){} setPaused(true); }
  };
  const end = () => {
    tap('success'); live.current = false; try{ ExpoSpeechRecognitionModule.stop(); }catch(e){}
    const full = [...parts, interim].filter(Boolean).join('\n');
    setText(full); setSum(full.trim() ? localSummary(full, contact || {name: newName, org: newOrg, event: ev.on ? ev.name : ''}, secs, me?.name) : null); setPhase('done');
  };
  const resummarise = () => setSum(text.trim() ? localSummary(text, contact || {name: newName, org: newOrg, event: ev.on ? ev.name : ''}, secs, me?.name) : null);

  const save = (andSend?: boolean) => {
    let k: Contact | undefined = contact || undefined;
    if(!k){
      if(!newName.trim()){ toast('Add who you met, or pick a lead', true); return; }
      k = addContact({name: newName.trim(), org: newOrg.trim(), src: 'meet', event: ev.on ? ev.name : ''});
    }
    const s = text.trim() ? localSummary(text, k, secs, me?.name) : undefined;
    const m: Meeting = {id: uid(), at: Date.now() - secs * 1000, dur: secs, lang, text, summary: s};
    const cur = useApp.getState().contacts.find(x => x.id === k!.id)!;
    update(k.id, {meetings: [...(cur.meetings || []), m], ...(stageOf(cur) === 'New' || stageOf(cur) === 'Contacted' ? {stage: 'Meeting'} : {}), ...(s?.rating && !cur.rating ? {rating: s.rating} : {})});
    toast('Meeting saved to ' + (k.name || 'the lead'));
    if(andSend && s){
      const t = s.followup || ''; update(k.id, {followedAt: Date.now()});
      if(digits(k.wa || k.tel)) Linking.openURL('https://wa.me/' + digits(k.wa || k.tel) + '?text=' + encodeURIComponent(t));
      else if(k.email) Linking.openURL('mailto:' + k.email + '?subject=' + encodeURIComponent('Recap: our meeting') + '&body=' + encodeURIComponent(t));
      else Clipboard.setStringAsync(t).then(() => toast('Recap copied. This lead has no phone or email.'));
    }
    router.replace({pathname: '/lead/[id]', params: {id: k.id}});
  };

  const filtered = contacts.filter(k => !q.trim() || [k.name, k.org].some(v => (v || '').toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 8);
  const head = <Row style={{paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: 6}}>
    <Pressable accessibilityLabel="Close" onPress={() => { live.current = false; try{ ExpoSpeechRecognitionModule.abort(); }catch(e){} router.back(); }} style={[s.x, {backgroundColor: phase === 'rec' ? '#ffffff1a' : c.surf, borderColor: phase === 'rec' ? 'transparent' : c.line}]}>
      <Text style={{fontSize: 24, lineHeight: 26, color: phase === 'rec' ? '#fff' : c.ink}}>×</Text></Pressable>
    <Text style={{flex: 1, fontFamily: F.xb, fontSize: 22, letterSpacing: -.8, color: phase === 'rec' ? '#fff' : c.ink}}>{phase === 'done' ? 'Meeting summary' : 'Instant meeting'}</Text>
  </Row>;

  // ---------- 1. set up ----------
  if(phase === 'setup') return <View style={{flex: 1, backgroundColor: c.bg}}>
    {head}
    <ScrollView contentContainerStyle={{padding: 18, paddingBottom: insets.bottom + 30}} keyboardShouldPersistTaps="handled">
      <View style={[s.hero, {backgroundColor: c.dark}]}>
        <View style={s.heroMic}><Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round"><Path d={MIC} /></Svg></View>
        <Text style={{fontFamily: F.xb, fontSize: 22, color: '#fff', letterSpacing: -.6, marginTop: 14}}>Talk. Tappio takes the notes.</Text>
        <Text style={{fontFamily: F.r, fontSize: 14, color: '#bdbdbb', marginTop: 6, lineHeight: 20}}>Live transcript while you talk, then a summary with key points, action items, amounts and dates. The summary is made on your phone.</Text>
      </View>
      <Label>Who are you meeting?</Label>
      {contact ? <Row style={{...s.pick, backgroundColor: c.surf, borderColor: c.or}}>
        <View style={[s.mono, {backgroundColor: c.dark}]}><Text style={{color: '#fff', fontFamily: F.b}}>{initials(contact.name)}</Text></View>
        <View style={{flex: 1}}><Text style={{fontFamily: F.b, fontSize: 16, color: c.ink}}>{contact.name}</Text><Text style={{fontFamily: F.r, fontSize: 13, color: c.mute}}>{contact.org}</Text></View>
        <Btn small kind="ghost" label="Change" onPress={() => setWho(null)} />
      </Row> : <>
        {contacts.length > 0 && <TextInput value={q} onChangeText={setQ} placeholder="Search your leads" placeholderTextColor={c.mute} style={[s.search, {backgroundColor: c.surf, borderColor: c.line, color: c.ink}]} />}
        <Row wrap style={{marginTop: 10}}>{filtered.map(k => <Chip key={k.id} label={k.name || k.org || 'Lead'} onPress={() => setWho(k.id)} />)}</Row>
        <P mute style={{marginTop: 12, fontSize: 13}}>Or someone new. You can add their name at the end.</P>
      </>}
      <Label>Language</Label>
      <Row wrap>{LANGS.map(([v, l]) => <Chip key={v} label={l} on={lang === v} onPress={() => setPrefs({lang: v})} />)}</Row>
      <Btn label="Start recording" onPress={start} style={{marginTop: 24}} icon={<Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round"><Path d={MIC} /></Svg>} />
      <P mute style={{marginTop: 12, fontSize: 12, textAlign: 'center'}}>{Platform.OS === 'android' ? 'Uses your phone\'s speech recognition (Google). ' : 'Uses Apple speech recognition. '}Only the transcript text is kept, on this phone.</P>
    </ScrollView>
  </View>;

  // ---------- 2. recording ----------
  if(phase === 'rec') return <View style={{flex: 1, backgroundColor: '#0c0c0d'}}>
    {head}
    <View style={{alignItems: 'center', marginTop: 10}}>
      <View style={{width: 150, height: 150, alignItems: 'center', justifyContent: 'center'}}>
        <Animated.View style={[s.ring, {opacity: pulse.interpolate({inputRange: [0, 1], outputRange: [.5, 0]}), transform: [{scale: pulse.interpolate({inputRange: [0, 1], outputRange: [1, 1.7]})}]}]} />
        <Animated.View style={[s.level, {transform: [{scale: level.interpolate({inputRange: [0, 1], outputRange: [1, 1.35]})}]}]} />
        <View style={[s.micBig, {backgroundColor: paused ? '#444' : OR}]}><Svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round"><Path d={MIC} /></Svg></View>
      </View>
      <Text style={{fontFamily: F.xb, fontSize: 44, color: '#fff', letterSpacing: -1, fontVariant: ['tabular-nums']}}>{fmtDur(secs)}</Text>
      <Text style={{fontFamily: F.sb, fontSize: 14, color: err ? '#ffb199' : '#a8a8a6', marginTop: 4, textAlign: 'center', paddingHorizontal: 24}}>{paused ? 'Paused' : err || ('Listening' + (contact ? ' · ' + contact.name : '') + ' · live transcript on')}</Text>
      {Platform.OS === 'android' && !!svcName && <Text style={{fontFamily: F.m, fontSize: 12, color: '#77777a', marginTop: 4}}>Speech service: {svcName}{continuous ? '' : ' · restarts after pauses'}</Text>}
    </View>
    <ScrollView ref={scroller} style={[s.tx]} contentContainerStyle={{padding: 16}}>
      {!parts.length && !interim && <Text style={{color: '#77777a', fontFamily: F.m, fontSize: 15}}>The transcript appears here as you talk…</Text>}
      {parts.map((p, i) => <Text key={i} style={{color: '#f2f2f0', fontFamily: F.r, fontSize: 16, lineHeight: 24, marginBottom: 8}}>{p}</Text>)}
      {!!interim && <Text style={{color: '#a8a8a6', fontFamily: F.r, fontSize: 16, lineHeight: 24}}>{interim}</Text>}
    </ScrollView>
    <Row style={{padding: 18, paddingBottom: insets.bottom + 18}}>
      <Btn flex kind="dark" label={paused ? 'Resume' : 'Pause'} onPress={togglePause} style={{borderColor: '#333'}} />
      <Btn flex label="End & summarise" onPress={end} />
    </Row>
  </View>;

  // ---------- 3. summary ----------
  return <View style={{flex: 1, backgroundColor: c.bg}}>
    {head}
    <ScrollView contentContainerStyle={{padding: 18, paddingBottom: insets.bottom + 30}} keyboardShouldPersistTaps="handled">
      <Row wrap style={{marginBottom: 12}}>
        <Chip label={fmtDur(secs)} />{!!sum?.rating && <Chip label={RATE[sum.rating][0] + ' lead'} color={RATE[sum.rating][1]} on />}<Chip label="On-phone summary" />
      </Row>
      {!contact && <>
        <Label>Who did you meet?</Label>
        <Row><Field style={{flex: 1}} label="Name" value={newName} onChangeText={setNewName} onEndEditing={resummarise} /><Field style={{flex: 1}} label="Company" value={newOrg} onChangeText={setNewOrg} onEndEditing={resummarise} /></Row>
        {contacts.length > 0 && <Row wrap>{contacts.slice(0, 6).map(k => <Chip key={k.id} label={k.name || 'Lead'} onPress={() => setWho(k.id)} />)}</Row>}
      </>}
      {sum ? <View style={[s.sum, {backgroundColor: c.surf, borderColor: c.line}]}>
        <Text style={{fontFamily: F.r, fontSize: 16, lineHeight: 23, color: c.ink}}>{sum.summary}</Text>
        {sum.points.length > 0 && <><Label>Key points</Label>{sum.points.map((k, i) => <Text key={i} style={[s.li, {color: c.ink}]}>•  {k}</Text>)}</>}
        {sum.actions.length > 0 && <><Label>Action items</Label>{sum.actions.map((k, i) => <Text key={i} style={[s.li, {color: c.ink}]}>☐  {k}</Text>)}</>}
        {(sum.amounts.length > 0 || sum.dates.length > 0) && <><Label>Mentioned</Label><Row wrap>{[...sum.amounts, ...sum.dates].map(x => <Chip key={x} label={x} />)}</Row></>}
      </View> : <P mute>Nothing was transcribed. You can type notes below and they'll be summarised.</P>}
      <Label>Transcript</Label>
      <TextInput value={text} onChangeText={setText} onEndEditing={resummarise} multiline placeholder="Type or fix the transcript" placeholderTextColor={c.mute} style={[s.edit, {backgroundColor: c.field, borderColor: c.line, color: c.ink}]} />
      <Btn label="Save to lead" onPress={() => save()} style={{marginTop: 18}} />
      {!!sum && <Btn kind="dark" label="Save & send recap" onPress={() => save(true)} style={{marginTop: 10}} />}
      {!!sum && <Btn kind="sec" label="Copy summary" onPress={() => Clipboard.setStringAsync(summaryText(sum)).then(() => toast('Summary copied'))} style={{marginTop: 10}} />}
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  x: {width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  hero: {borderRadius: 24, padding: 20},
  heroMic: {width: 56, height: 56, borderRadius: 18, backgroundColor: OR, alignItems: 'center', justifyContent: 'center'},
  pick: {borderWidth: 2, borderRadius: 18, padding: 12},
  mono: {width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center'},
  search: {height: 46, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 15, fontFamily: F.r},
  ring: {position: 'absolute', width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: OR},
  level: {position: 'absolute', width: 110, height: 110, borderRadius: 55, backgroundColor: OR + '33'},
  micBig: {width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center'},
  tx: {flex: 1, marginHorizontal: 18, marginTop: 18, borderRadius: 20, backgroundColor: '#18181a', borderWidth: 1, borderColor: '#2a2a2d'},
  sum: {borderWidth: 1, borderRadius: 20, padding: 16},
  li: {fontFamily: F.r, fontSize: 15, lineHeight: 22, marginBottom: 6},
  edit: {minHeight: 140, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 15, fontFamily: F.r, textAlignVertical: 'top'},
});
