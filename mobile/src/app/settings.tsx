// Settings: appearance, backup and restore, privacy.
import React from 'react';
import { Linking, Platform, Text } from 'react-native';
import { useApp, backupJson } from '../lib/store';
import { pickText, shareFile } from '../lib/files';
import { Chip, Label, Option, P, Row, Screen, useToast } from '../ui/kit';
import { F, useColors } from '../ui/theme';

export default function Settings(){
  const c = useColors(), toast = useToast();
  const mode = useApp(s => s.prefs.mode), setPrefs = useApp(s => s.setPrefs), restore = useApp(s => s.restore), n = useApp(s => s.contacts.length);
  const doRestore = async () => {
    try{
      const t = await pickText(); if(!t) return;
      const o = JSON.parse(t);
      if(!o || (!o.contacts && !o.cards)) throw new Error('not a backup');
      const added = restore(o);
      toast(added ? `Restored ${added} ${added === 1 ? 'lead' : 'leads'}` : 'Backup read. No new leads to add.');
    }catch(e){ toast('That file isn\'t a Tappio backup', true); }
  };
  return <Screen title="Settings">
    <Label>Appearance</Label>
    <Row>{(['auto', 'light', 'dark'] as const).map(m => <Chip key={m} label={m === 'auto' ? 'Auto' : m === 'light' ? 'Light' : 'Dark'} on={mode === m} onPress={() => setPrefs({mode: m})} />)}</Row>

    <Label>Backup</Label>
    <Option title="Back up everything" sub={`Your cards and ${n} ${n === 1 ? 'lead' : 'leads'} in one file. Save it to Drive or email it to yourself.`} badge="⤓"
      onPress={() => shareFile('Tappio_backup_' + new Date().toISOString().slice(0, 10) + '.json', backupJson(), 'application/json', 'Save backup')} />
    <Option title="Restore from a backup" sub="From this app or the Tappio web app. Leads are added, nothing is overwritten." badge="⤒" onPress={doRestore} />

    <Label>Privacy</Label>
    <P mute>Tappio has no accounts and no servers. Everything you save stays on this phone. Your card's details travel inside the link you share.</P>
    <Option title="Privacy policy" onPress={() => Linking.openURL('https://web01labs.com/tappio/privacy.html')} />
    {Platform.OS === 'web' && <Option title="☕ Buy me a coffee" sub="Tappio is free, with no ads. Enjoying it?" onPress={() => Linking.openURL('https://ko-fi.com/ameykulkarni10')} />}
    <Text style={{fontFamily: F.r, fontSize: 12, color: c.mute, textAlign: 'center', marginTop: 20}}>Tappio 1.0 · Free, no account needed</Text>
  </Screen>;
}
