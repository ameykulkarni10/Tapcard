// Event mode: tag every lead with the show you're at, with an optional daily goal.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../lib/store';
import { Btn, Field, P, Row, Sheet } from './kit';
import { F, useColors } from './theme';

export function EventSheet({ open, onClose, onStarted }: { open: boolean; onClose: () => void; onStarted?: () => void }){
  const ev = useApp(s => s.event), setEvent = useApp(s => s.setEvent);
  const [name, setName] = useState(ev.name), [goal, setGoal] = useState(ev.goal ? String(ev.goal) : '');
  return <Sheet open={open} onClose={onClose} title="Event mode">
    <P mute style={{marginBottom: 14}}>Every lead you capture is tagged with this event, so leads and the event report stay together.</P>
    <Field label="Event name" value={name} onChangeText={setName} placeholder="e.g. GITEX Global 2026" autoFocus />
    <Field label="Lead goal per day (optional)" value={goal} onChangeText={v => setGoal(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="e.g. 50" />
    <Btn label="Start event mode" disabled={!name.trim()} onPress={() => { setEvent({name: name.trim(), on: true, goal: parseInt(goal, 10) || 0}); onClose(); onStarted?.(); }} />
  </Sheet>;
}

export function EventBar(){
  const c = useColors();
  const ev = useApp(s => s.event), setEvent = useApp(s => s.setEvent);
  const today = useApp(s => s.todayAtEvent());
  const [open, setOpen] = useState(false);
  const g = ev.goal || 0;
  if(!(ev.on && ev.name)) return <>
    <Row style={{borderWidth: 1, borderColor: c.line, backgroundColor: c.surf, borderRadius: 18, padding: 12, marginBottom: 14}}>
      <View style={{flex: 1}}><Text style={{fontFamily: F.sb, color: c.ink, fontSize: 15}}>At an event?</Text><Text style={{fontFamily: F.r, color: c.mute, fontSize: 13}}>Tag everyone you meet with the show name.</Text></View>
      <Btn small kind="dark" label="Event mode" onPress={() => setOpen(true)} />
    </Row>
    <EventSheet open={open} onClose={() => setOpen(false)} />
  </>;
  return <>
    <View style={{borderWidth: 1, borderColor: c.or + '55', backgroundColor: c.orSoft, borderRadius: 18, padding: 12, marginBottom: 14, gap: 8}}>
      <Row>
        <View style={{width: 10, height: 10, borderRadius: 5, backgroundColor: c.or}} />
        <Text style={{flex: 1, fontFamily: F.sb, color: c.ink, fontSize: 14}} numberOfLines={2}>{ev.name} · {g ? `${today} of ${g} leads today${today >= g ? ' · goal reached' : ''}` : `${today} met today`}</Text>
        <Btn small kind="sec" label="Change" onPress={() => setOpen(true)} />
        <Btn small kind="ghost" label="End" onPress={() => setEvent({...ev, on: false})} />
      </Row>
      {g > 0 && <View style={{height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden'}}><View style={{width: `${Math.min(100, today / g * 100)}%`, height: '100%', backgroundColor: c.or}} /></View>}
    </View>
    <EventSheet open={open} onClose={() => setOpen(false)} />
  </>;
}
