// Sheet shown after scanning someone: check details, rate, add a note, set a follow-up, save.
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Contact, RATE, Rating, reminderIcs } from '../lib/core';
import { useApp } from '../lib/store';
import { shareFile, safeName } from '../lib/files';
import { Btn, Chip, Field, Label, Row, Sheet, tap, useToast } from './kit';
import { CardFace } from './CardView';
import { useColors } from './theme';

export function SaveLead({ found, onClose }: { found: Partial<Contact> | null; onClose: (saved?: Contact) => void }){
  const c = useColors(), toast = useToast();
  const addContact = useApp(s => s.addContact), ev = useApp(s => s.event), updateContact = useApp(s => s.updateContact);
  const [d, setD] = useState<Partial<Contact>>({}), [rating, setRating] = useState<Rating>(''), [note, setNote] = useState(''), [days, setDays] = useState(0);
  useEffect(() => { if(found){ setD(found); setRating(''); setNote(''); setDays(0); } }, [found]);
  const save = async () => {
    const n = addContact({...d, rating, note: note.trim(), event: ev.on ? ev.name : '', src: d.src || 'qr'});
    tap('success'); toast((n.name || 'Contact') + ' saved to your leads');
    if(days){
      const when = new Date(); when.setDate(when.getDate() + days); when.setHours(9, 0, 0, 0);
      updateContact(n.id, {remindAt: when.getTime(), remindSet: Date.now()});
      await shareFile('Follow_up_' + safeName(n.name) + '.ics', reminderIcs(n, when), 'text/calendar', 'Add follow-up to calendar').catch(() => {});
    }
    onClose(n);
  };
  const edit = (k: keyof Contact) => (v: string) => setD(o => ({...o, [k]: v}));
  return <Sheet open={!!found} onClose={() => onClose()} title="Save this contact">
    <View style={{marginBottom: 14}}><CardFace p={d as any} /></View>
    {d.src === 'paper' && <>
      <Field label="Name" value={d.name || ''} onChangeText={edit('name')} />
      <Row><Field style={{flex: 1}} label="Job title" value={d.title || ''} onChangeText={edit('title')} /><Field style={{flex: 1}} label="Company" value={d.org || ''} onChangeText={edit('org')} /></Row>
      <Row><Field style={{flex: 1}} label="Phone" value={d.tel || ''} onChangeText={edit('tel')} keyboardType="phone-pad" /><Field style={{flex: 1}} label="Email" value={d.email || ''} onChangeText={edit('email')} autoCapitalize="none" /></Row>
    </>}
    {ev.on && !!ev.name && <Text style={{color: c.mute, marginBottom: 8}}>Tagged: {ev.name}</Text>}
    <Label>How hot is this lead?</Label>
    <Row>{(Object.keys(RATE) as Array<keyof typeof RATE>).map(k => <Chip key={k} label={RATE[k][0]} color={RATE[k][1]} on={rating === k} onPress={() => setRating(rating === k ? '' : k)} />)}</Row>
    <View style={{height: 12}} />
    <Field label="Note" value={note} onChangeText={setNote} placeholder="What did you talk about?" multiline />
    <Label>Remind me to follow up</Label>
    <Row wrap>{[[0, 'No reminder'], [1, 'Tomorrow'], [3, 'In 3 days'], [7, 'Next week']].map(([v, l]) => <Chip key={v} label={l as string} on={days === v} onPress={() => setDays(v as number)} />)}</Row>
    <Btn label="Save to my leads" onPress={save} style={{marginTop: 18}} />
  </Sheet>;
}
