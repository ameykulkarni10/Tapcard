// My card: the card, tap to flip to its QR code, share the link.
import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../lib/store';
import { cardLink, hasProfile, vcard } from '../lib/core';
import { shareFile, safeName, shareText } from '../lib/files';
import { Btn, Chip, H, P, Panel, Row, Screen, useToast } from '../ui/kit';
import { FlipCard } from '../ui/CardView';
import { F, useColors } from '../ui/theme';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function MyCard(){
  const c = useColors(), toast = useToast();
  const cards = useApp(s => s.cards), active = useApp(s => s.active), setActive = useApp(s => s.setActive);
  const p = cards[active] || cards[0];
  const first = (p.name || '').split(' ')[0];
  const share = async () => {
    if(!hasProfile(p)){ router.navigate('/edit'); return; }
    await shareText((p.name ? p.name + (p.title ? ', ' + p.title : '') + '\n' : '') + cardLink(p), 'My card');
  };
  return <Screen title="My card" sub="Tap the card to show your QR code">
    <Text style={{fontFamily: F.xb, fontSize: 30, letterSpacing: -1.2, color: c.ink, marginBottom: 14}}>{greet()}{first ? ', ' + first : ''}.</Text>
    {cards.length > 1 && <Row wrap style={{marginBottom: 14}}>{cards.map((k, i) => <Chip key={k.id} label={k.label || 'Card ' + (i + 1)} on={i === active} onPress={() => setActive(i)} />)}</Row>}
    {!hasProfile(p) && <Panel style={{marginBottom: 16, backgroundColor: c.orSoft, borderColor: c.or + '44'}}>
      <H style={{fontSize: 18}}>Set up your card</H>
      <P mute>Add your name and contact details. People you meet scan your QR code and save you, no app needed.</P>
      <Btn label="Add my details" onPress={() => router.navigate('/edit')} style={{marginTop: 12}} />
    </Panel>}
    <FlipCard p={p} />
    <View style={{gap: 10, marginTop: 20}}>
      <Btn label="Share my card link" onPress={share} />
      <Row>
        <Btn kind="sec" flex label="Send contact file" onPress={() => hasProfile(p) ? shareFile(safeName(p.name) + '.vcf', vcard(p), 'text/vcard', 'Save contact') : toast('Add your details first', true)} />
        <Btn kind="sec" flex label="Edit card" onPress={() => router.navigate('/edit')} />
      </Row>
    </View>
    <P mute style={{marginTop: 18, fontSize: 13, textAlign: 'center'}}>Your card opens in any phone browser. Nothing is uploaded: the details travel inside the link.</P>
  </Screen>;
}
