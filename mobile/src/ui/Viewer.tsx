// The page people see when they scan a Tappio QR code or open a card link.
// It runs in their browser (no app needed) and shows the sender's animated design.
import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Card, F as FIELDS, funOf, href, showHandle, unpack, vcard } from '../lib/core';
import { shareFile, safeName } from '../lib/files';
import { CardStage } from './cards/Stage';
import { F, OR } from './theme';

export const SITE = 'https://web01labs.com/tappio/';

export function readHashCard(): Card | null {
  if(Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const m = window.location.hash.match(/c=([A-Za-z0-9_-]+)/);
  const p = m ? unpack(m[1]) : null;
  return p ? {id: 'shared', ...p} as Card : null;
}

const ROWS: [keyof Card, string, (v: string) => string][] = [
  ['tel', 'Call', v => v],
  ['wa', 'WhatsApp', v => v],
  ['email', 'Email', v => v],
  ['url', 'Website', v => v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')],
  ['li', 'LinkedIn', v => showHandle(v)],
  ['ig', 'Instagram', v => '@' + showHandle(v)],
  ['x', 'X', v => '@' + showHandle(v)],
  ['adr', 'Address', v => v],
];

export function CardViewer({ p }: { p: Card }){
  const f = funOf(p), { width } = useWindowDimensions();
  const [ar, setAr] = useState(false);
  const hasAr = !!(p.na || p.ta || p.oa);
  const cards = useMemo(() => [p], [p]);
  const w = Math.min(width - 32, 460);
  const save = () => shareFile(safeName(p.name) + '.vcf', vcard(p), 'text/vcard');
  const open = (k: keyof Card) => { const v = String(p[k] || ''); Linking.openURL(href[k as string] ? href[k as string](v) : v).catch(() => {}); };
  const dark = isDark(f.bg);
  const ink = dark ? '#ffffff' : '#141414', sub = dark ? 'rgba(255,255,255,.72)' : 'rgba(0,0,0,.6)', panel = dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.78)', line = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.07)';
  const name = ar && p.na ? p.na : p.name, title = ar && p.ta ? p.ta : p.title, org = ar && p.oa ? p.oa : p.org;
  return <ScrollView style={{flex: 1, backgroundColor: mix(f.bg, dark ? '#000000' : '#ffffff', .55)}} contentContainerStyle={{alignItems: 'center', paddingTop: 28, paddingBottom: 40, paddingHorizontal: 16}}>
    <View style={{width: w}}>
      <CardStage cards={cards} index={0} onIndex={() => {}} onShare={save} onShow={() => {}} />
      <Text style={{textAlign: 'center', color: sub, fontFamily: F.m, fontSize: 12, marginTop: 14}}>Drag the card to tilt it · tap to flip · double-tap for a surprise</Text>

      <View style={{marginTop: 22, alignItems: ar ? 'flex-end' : 'flex-start'}}>
        <Text style={{color: ink, fontFamily: F.xb, fontSize: 28, letterSpacing: -.5, writingDirection: ar ? 'rtl' : 'ltr'}}>{name}</Text>
        {!!(title || org) && <Text style={{color: sub, fontFamily: F.m, fontSize: 15, marginTop: 4, writingDirection: ar ? 'rtl' : 'ltr'}}>{[title, org].filter(Boolean).join(' · ')}</Text>}
        {!!p.bio && !ar && <Text style={{color: sub, fontFamily: F.r, fontSize: 14, lineHeight: 20, marginTop: 10}}>{p.bio}</Text>}
        {hasAr && <Pressable onPress={() => setAr(!ar)} style={{marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: line}}>
          <Text style={{color: ink, fontFamily: F.sb, fontSize: 12}}>{ar ? 'English' : 'العربية'}</Text>
        </Pressable>}
      </View>

      <Pressable onPress={save} style={({pressed}) => ({marginTop: 22, backgroundColor: OR, borderRadius: 16, paddingVertical: 16, alignItems: 'center', opacity: pressed ? .85 : 1})}>
        <Text style={{color: '#fff', fontFamily: F.b, fontSize: 16}}>Save contact</Text>
      </Pressable>

      <View style={{marginTop: 14, backgroundColor: panel, borderRadius: 18, overflow: 'hidden'}}>
        {ROWS.filter(([k]) => p[k]).map(([k, label, show], i) =>
          <Pressable key={k} onPress={() => open(k)} style={({pressed}) => ({flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: line, opacity: pressed ? .6 : 1})}>
            <Text style={{color: sub, fontFamily: F.sb, fontSize: 13, width: 88}}>{label}</Text>
            <Text numberOfLines={1} style={{flex: 1, color: ink, fontFamily: F.m, fontSize: 15}}>{show(String(p[k]))}</Text>
            <Text style={{color: f.accent === f.bg ? OR : (dark ? '#fff' : OR), fontFamily: F.b, fontSize: 16}}>›</Text>
          </Pressable>)}
      </View>

      <Pressable onPress={() => Linking.openURL(SITE)} style={{marginTop: 28, alignItems: 'center'}}>
        <Text style={{color: sub, fontFamily: F.m, fontSize: 13}}>Made with <Text style={{color: ink, fontFamily: F.b}}>Tappio</Text> · Get your own free card</Text>
      </Pressable>
    </View>
  </ScrollView>;
}

// colour helpers
const rgb = (h: string) => { const s = h.replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s.slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function isDark(h: string){ try{ const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 < 140; }catch(e){ return false; } }
function mix(a: string, b: string, t: number){ try{ const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }catch(e){ return a; } }
void FIELDS;
