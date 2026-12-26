// Edit card: design, colours, logo and details (English + Arabic).
import React, { useState } from 'react';
import { Alert, Image, Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { saveNow, useApp } from '../lib/store';
import { Card, COLLECTIONS, FUN, funOf, hasProfile } from '../lib/core';
import { Btn, Chip, Field, Label, P, Row, Screen, tap, useToast } from '../ui/kit';
import { CardFace } from '../ui/CardView';
import { F, useColors } from '../ui/theme';

const HEX = /^#[0-9a-f]{6}$/i;
export default function Edit(){
  const c = useColors(), toast = useToast();
  const card = useApp(s => s.cards[s.active]), saveCard = useApp(s => s.saveCard), cards = useApp(s => s.cards), addCard = useApp(s => s.addCard), removeCard = useApp(s => s.removeCard);
  const [lang, setLang] = useState<'en' | 'ar'>('en');
  const [col, setCol] = useState(funOf(card).cat || 'Playful');
  const set = (k: keyof Card) => (v: string) => saveCard({[k]: v});
  const pickLogo = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: .6, base64: true});
    if(r.canceled || !r.assets?.[0]?.base64) return;
    const a = r.assets[0];
    if(a.base64!.length > 400000){ toast('That image is too large. Pick a smaller logo.', true); return; }
    saveCard({logo: 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64}); tap('success');
  };
  const done = () => {
    if(!hasProfile(card)){ tap('error'); toast('Add your name, phone or email first', true); return; }
    if(!saveNow()){ toast('Could not save. Please try again.', true); return; }
    tap('success'); Keyboard.dismiss();
    router.navigate({pathname: '/', params: {saved: String(Date.now())}});
  };
  const f = (k: keyof Card, label: string, extra: any = {}) => <Field label={label} value={(card as any)[k] || ''} onChangeText={set(k)} {...extra} />;
  return <View style={{flex: 1}}><Screen title="Edit card" sub="Tap Save card when you’re done">
    <CardFace p={card} lang={lang} live />
    {!!(card.na || card.ta || card.oa) && <Row style={{marginTop: 10, justifyContent: 'center'}}><Chip label="English" on={lang === 'en'} onPress={() => setLang('en')} /><Chip label="عربي" on={lang === 'ar'} onPress={() => setLang('ar')} /></Row>}

    <Label>Design · {Object.keys(FUN).length} to choose from</Label>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, paddingRight: 10, marginBottom: 12}}>
      {COLLECTIONS.map(k => <Chip key={k} label={k} on={col === k} onPress={() => setCol(k)} />)}
    </ScrollView>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12}}>
      {Object.values(FUN).filter(d => d.cat === col).map(d => <Pressable key={d.id} onPress={() => { tap(); saveCard({t: d.id}); }} style={({ pressed }) => ({width: '48.5%', transform: [{scale: pressed ? .95 : 1}]})}>
        <View style={{borderRadius: 16, borderWidth: 3, borderColor: card.t === d.id ? c.or : 'transparent', padding: 2}}>
          <CardFace p={{...card, t: d.id, logo: undefined}} compact />
        </View>
        <Text style={{fontFamily: F.sb, fontSize: 12, color: card.t === d.id ? c.or : c.ink, textAlign: 'center', marginTop: 4}}>{d.label}{d.foil ? ' ✦' : ''}</Text>
      </Pressable>)}
    </View>
    <P mute style={{fontSize: 12, marginTop: 8}}>✦ has a holographic foil that shimmers when you tilt your phone.</P>

    <Label>Your brand colours</Label>
    <Row>
      <ColorBox label="Start" value={card.c1 || ''} onChange={v => saveCard({c1: v, ...(HEX.test(v) && HEX.test(card.c2 || '') ? {t: 'custom'} : {})})} />
      <ColorBox label="End" value={card.c2 || ''} onChange={v => saveCard({c2: v, ...(HEX.test(v) && HEX.test(card.c1 || '') ? {t: 'custom'} : {})})} />
    </Row>
    <P mute style={{fontSize: 12, marginTop: 6}}>Type two colours like #0b5cc4 to make a custom design.</P>
    <Row style={{marginTop: 12}}>
      {card.logo ? <Image source={{uri: card.logo}} style={{width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff'}} /> : null}
      <Btn kind="sec" small label={card.logo ? 'Change logo' : 'Add company logo'} onPress={pickLogo} />
      {!!card.logo && <Btn kind="ghost" small label="Remove" onPress={() => saveCard({logo: undefined})} />}
    </Row>

    <Label>Details</Label>
    {f('name', 'Full name', {autoComplete: 'name', textContentType: 'name'})}
    {f('title', 'Job title')}
    {f('org', 'Company')}
    {f('tel', 'Mobile', {keyboardType: 'phone-pad', autoComplete: 'tel'})}
    {f('wa', 'WhatsApp (if different)', {keyboardType: 'phone-pad'})}
    {f('email', 'Email', {keyboardType: 'email-address', autoCapitalize: 'none', autoComplete: 'email'})}
    {f('url', 'Website', {autoCapitalize: 'none', keyboardType: 'url'})}
    {f('li', 'LinkedIn', {autoCapitalize: 'none'})}
    {f('ig', 'Instagram', {autoCapitalize: 'none'})}
    {f('x', 'X (Twitter)', {autoCapitalize: 'none'})}
    {f('adr', 'Address')}
    {f('bio', 'Short bio', {multiline: true, maxLength: 200})}

    <Label>Arabic (optional)</Label>
    {f('na', 'الاسم — Name in Arabic', {textAlign: 'right'})}
    {f('ta', 'المسمى الوظيفي — Job title', {textAlign: 'right'})}
    {f('oa', 'الشركة — Company', {textAlign: 'right'})}

    <Label>Cards</Label>
    {f('label', 'Card name', {placeholder: 'e.g. Work, Personal'})}
    <Row>
      <Btn kind="sec" small label="Add another card" onPress={addCard} />
      {cards.length > 1 && <Btn kind="danger" small label="Delete this card" onPress={() => Alert.alert('Delete this card?', 'This can\'t be undone.', [{text: 'Cancel', style: 'cancel'}, {text: 'Delete', style: 'destructive', onPress: () => removeCard(card.id)}])} />}
    </Row>
  </Screen>
  <SaveBar onSave={done} />
  </View>;
}

function ColorBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }){
  const c = useColors();
  return <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.line, backgroundColor: c.field, borderRadius: 14, paddingHorizontal: 10, height: 50}}>
    <View style={{width: 26, height: 26, borderRadius: 8, backgroundColor: HEX.test(value) ? value : c.line}} />
    <TextInput value={value} onChangeText={v => onChange(v.trim())} placeholder={label + ' #hex'} placeholderTextColor={c.mute} autoCapitalize="none" maxLength={7} style={{flex: 1, color: c.ink, fontFamily: F.m, fontSize: 15}} />
  </View>;
}

function SaveBar({ onSave }: { onSave: () => void }){
  const c = useColors(), insets = useSafeAreaInsets();
  return <View style={{position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.line}}>
    <Btn label="Save card" onPress={onSave} />
  </View>;
}
