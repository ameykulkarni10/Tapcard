// Visitor kiosk: leave a phone or tablet at your stand and visitors type in their own details.
// Each sign-up becomes a lead tagged with the event. To leave, hold × for 2 seconds and enter your PIN.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasProfile } from '../lib/core';
import { useApp } from '../lib/store';
import { Btn, Field, P, Panel, Screen, Sheet, tap, useToast } from '../ui/kit';
import { F, OR, useColors } from '../ui/theme';

const EMPTY = {name: '', org: '', title: '', email: '', tel: '', note: ''};

export default function Kiosk(){
  const c = useColors(), toast = useToast();
  const ev = useApp(s => s.event), setEvent = useApp(s => s.setEvent);
  const [running, setRunning] = useState(false);
  const [name, setName] = useState(ev.on ? ev.name : ''), [pin, setPin] = useState('');
  const start = () => {
    if(!name.trim()){ toast('Name the event first', true); return; }
    if(!/^\d{4}$/.test(pin)){ toast('Choose a 4-digit PIN', true); return; }
    if(!ev.on || ev.name !== name.trim()) setEvent({...ev, name: name.trim(), on: true});
    tap('success'); setRunning(true);
  };
  if(running) return <KioskForm pin={pin} event={name.trim()} onExit={() => { setRunning(false); setPin(''); }} />;
  return <Screen title="Visitor kiosk" sub="Visitors add their own details">
    <Panel>
      <P>Leave this phone or a tablet at your stand. Visitors type in their name and contact details, and each one is saved as a lead for this event.</P>
      <Field label="Event" value={name} onChangeText={setName} placeholder="e.g. GITEX Global" style={{marginTop: 14}} />
      <Field label="Exit PIN" hint="You need it to leave the kiosk. Visitors can't get to your leads." value={pin} onChangeText={t => setPin(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" secureTextEntry placeholder="4 digits" />
      <Btn label="Start kiosk" onPress={start} style={{marginTop: 6}} />
    </Panel>
    <P mute style={{fontSize: 13, marginTop: 14}}>Tip: turn on screen pinning in Android settings (Security → App pinning) so visitors can't leave the app.</P>
  </Screen>;
}

function KioskForm({ pin, event, onExit }: { pin: string; event: string; onExit: () => void }){
  useKeepAwake();
  const c = useColors(), insets = useSafeAreaInsets(), toast = useToast();
  const add = useApp(s => s.addContact), me = useApp(s => s.cards.find(hasProfile));
  const [f, setF] = useState(EMPTY), [done, setDone] = useState(false), [ask, setAsk] = useState(false), [entry, setEntry] = useState('');
  const [count, setCount] = useState(0);
  const hold = useRef(new Animated.Value(0)).current, holdAnim = useRef<Animated.CompositeAnimation | null>(null);
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => true); return () => b.remove(); }, []);   // back button stays in the kiosk
  const set = (k: keyof typeof EMPTY) => (v: string) => setF(o => ({...o, [k]: v}));
  const submit = () => {
    if(!f.name.trim()){ toast('Please add your name', true); return; }
    if(!f.email.trim() && !f.tel.trim()){ toast('Please add an email or phone number', true); return; }
    if(f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())){ toast('That email doesn’t look right', true); return; }
    const o: any = {}; for(const [k, v] of Object.entries(f)) if(v.trim()) o[k] = v.trim();
    add({...o, src: 'kiosk', event});
    tap('success'); setCount(n => n + 1); setDone(true);
    pop.setValue(0); Animated.spring(pop, {toValue: 1, useNativeDriver: true, friction: 5}).start();
    setTimeout(() => { setDone(false); setF(EMPTY); }, 3500);
  };
  const holdStart = () => { holdAnim.current = Animated.timing(hold, {toValue: 1, duration: 2000, useNativeDriver: false}); holdAnim.current.start(({finished}) => { if(finished){ tap('medium'); setAsk(true); hold.setValue(0); } }); };
  const holdEnd = () => { holdAnim.current?.stop(); Animated.timing(hold, {toValue: 0, duration: 150, useNativeDriver: false}).start(); };
  const tryPin = (t: string) => {
    const v = t.replace(/\D/g, '').slice(0, 4); setEntry(v);
    if(v.length === 4){ if(v === pin){ setAsk(false); setEntry(''); toast(count === 1 ? '1 visitor signed up' : count + ' visitors signed up'); onExit(); router.navigate('/leads'); } else { tap('error'); setEntry(''); toast('Wrong PIN', true); } }
  };
  const brand = me?.org || me?.name || 'our stand';
  return <View style={{flex: 1, backgroundColor: c.bg}}>
    <View style={[s.top, {paddingTop: insets.top + 12}]}>
      <View style={{flex: 1}}><Text style={{color: c.mute, fontFamily: F.b, fontSize: 12, letterSpacing: 1.4}}>{event.toUpperCase()}</Text></View>
      <Pressable onPressIn={holdStart} onPressOut={holdEnd} accessibilityLabel="Hold for 2 seconds to leave the kiosk" style={[s.x, {borderColor: c.line}]}>
        <Animated.View style={[StyleSheet.absoluteFill, {borderRadius: 22, backgroundColor: OR, opacity: .25, transform: [{scale: hold}]}]} />
        <Text style={{color: c.mute, fontSize: 20, fontFamily: F.b}}>×</Text>
      </Pressable>
    </View>
    {done
      ? <View style={s.thanks}>
          <Animated.View style={{transform: [{scale: pop}], width: 96, height: 96, borderRadius: 48, backgroundColor: OR, alignItems: 'center', justifyContent: 'center'}}><Text style={{color: '#fff', fontSize: 48, fontFamily: F.xb}}>✓</Text></Animated.View>
          <Text style={{color: c.ink, fontFamily: F.xb, fontSize: 30, marginTop: 22, textAlign: 'center'}}>Thank you{f.name ? ', ' + f.name.trim().split(' ')[0] : ''}!</Text>
          <Text style={{color: c.mute, fontFamily: F.m, fontSize: 16, marginTop: 8, textAlign: 'center'}}>We’ll be in touch soon.</Text>
        </View>
      : <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{padding: 22, paddingBottom: insets.bottom + 40, maxWidth: 620, width: '100%', alignSelf: 'center'}} keyboardShouldPersistTaps="handled">
            <Text style={{color: c.ink, fontFamily: F.xb, fontSize: 34, letterSpacing: -1, lineHeight: 38}}>Hello! Leave your details with <Text style={{color: OR}}>{brand}</Text></Text>
            <Text style={{color: c.mute, fontFamily: F.m, fontSize: 15, marginTop: 8, marginBottom: 18}}>We’ll send you more information after the show.</Text>
            <Field label="Your name" value={f.name} onChangeText={set('name')} autoComplete="name" textContentType="name" />
            <Field label="Company" value={f.org} onChangeText={set('org')} autoComplete="organization" />
            <Field label="Job title" value={f.title} onChangeText={set('title')} />
            <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Phone" value={f.tel} onChangeText={set('tel')} keyboardType="phone-pad" autoComplete="tel" />
            <Field label="What are you interested in?" value={f.note} onChangeText={set('note')} multiline style={{minHeight: 84, textAlignVertical: 'top'}} />
            <Btn label="Send my details" onPress={submit} style={{marginTop: 6}} />
            <Text style={{color: c.mute, fontFamily: F.r, fontSize: 12, marginTop: 14, textAlign: 'center'}}>Your details go only to {brand}, saved on this device.</Text>
          </ScrollView>
        </KeyboardAvoidingView>}
    <Sheet open={ask} onClose={() => { setAsk(false); setEntry(''); }} title="Leave the kiosk">
      <P mute style={{marginBottom: 10}}>Enter your 4-digit PIN.</P>
      <TextInput autoFocus value={entry} onChangeText={tryPin} keyboardType="number-pad" secureTextEntry maxLength={4}
        style={{fontFamily: F.xb, fontSize: 32, letterSpacing: 18, textAlign: 'center', color: c.ink, backgroundColor: c.field, borderRadius: 16, paddingVertical: 14}} />
    </Sheet>
  </View>;
}

const s = StyleSheet.create({
  top: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 6},
  x: {width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden'},
  thanks: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30},
});
