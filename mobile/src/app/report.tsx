// Event report: pick an event, see how it went, and send the one-page report as a PDF, text or CSV.
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { RATE, STAGES, fmtDate } from '../lib/core';
import { useApp } from '../lib/store';
import { dateRange, eventList, pct, reportCsv, reportData, reportHtml, reportText } from '../lib/report';
import { safeName, shareFile, shareText } from '../lib/files';
import { Btn, Label, Option, P, Panel, Row, Screen, tap, useToast } from '../ui/kit';
import { F, OR, useColors } from '../ui/theme';

export default function ReportScreen(){
  const c = useColors(), toast = useToast();
  const contacts = useApp(s => s.contacts), cards = useApp(s => s.cards);
  const params = useLocalSearchParams<{ev?: string}>();
  const events = useMemo(() => eventList(contacts), [contacts]);
  const [ev, setEv] = useState<string | null>(params.ev || (events.length === 1 ? events[0].name : null));
  const R = useMemo(() => ev ? reportData(ev, contacts, cards) : null, [ev, contacts, cards]);
  const [busy, setBusy] = useState(false);

  if(!events.length) return <Screen title="Event report" sub="A one-page summary of every show">
    <Panel>
      <P>No event leads yet. Turn on event mode on the Scan screen, and every lead you capture is tagged with the event. Then come back here for the report.</P>
      <Btn label="Go to Scan" onPress={() => router.navigate('/scan')} style={{marginTop: 14}} />
    </Panel>
  </Screen>;

  if(!R) return <Screen title="Event report" sub="Pick an event">
    {events.map(e => <Option key={e.name} title={e.name} sub={(e.count === 1 ? '1 lead' : e.count + ' leads') + ' · ' + fmtDate(e.from) + (fmtDate(e.from) !== fmtDate(e.to) ? ' – ' + fmtDate(e.to) : '')} onPress={() => { tap(); setEv(e.name); }} />)}
  </Screen>;

  const name = safeName(R.ev);
  const pdf = async () => {
    if(busy) return; setBusy(true); tap('medium');
    try{
      const html = reportHtml(R);
      if(Platform.OS === 'web'){ const w = window.open('', '_blank'); w?.document.write(html); w?.document.close(); setTimeout(() => w?.print(), 400); return; }
      const { uri } = await Print.printToFileAsync({html});
      const out = new File(Paths.cache, name + '_report.pdf');
      try{ if(out.exists) out.delete(); }catch(e){}
      new File(uri).move(out);
      await Sharing.shareAsync(out.uri, {mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: R.ev + ' report'});
    }catch(e: any){ toast('Could not make the PDF: ' + (e?.message || e), true); }
    finally{ setBusy(false); }
  };
  const n = R.L.length;
  const seg = (['hot', 'warm', 'cold', 'none'] as const).filter(k => R.rate[k]);
  const segCol = (k: string) => k === 'none' ? '#c9c9c6' : RATE[k as 'hot'][1];
  const pipeMax = Math.max(1, ...STAGES.map(s => R.stage[s] || 0));
  return <Screen title={R.ev} sub={dateRange(R)} right={events.length > 1 ? <Pressable onPress={() => setEv(null)} hitSlop={10}><Text style={{color: OR, fontFamily: F.b}}>Events</Text></Pressable> : undefined}>
    <View style={s.kpis}>
      <Kpi big={n} label="Leads captured" bg={c.dark} ink="#fff" sub="#bdbdbb" />
      <Kpi big={R.rate.hot || 0} label="Hot leads" bg={OR} ink="#fff" sub="#ffe0d3" />
      <Kpi big={R.meetings} label="Meetings" bg={c.surf} ink={c.ink} sub={c.mute} line={c.line} />
      <Kpi big={pct(R, R.followed) + '%'} label="Followed up" bg={c.surf} ink={c.ink} sub={c.mute} line={c.line} />
    </View>

    <Label>Lead quality</Label>
    <View style={s.seg}>{seg.map(k => <View key={k} style={{flex: R.rate[k], backgroundColor: segCol(k)}} />)}</View>
    <Row wrap style={{marginTop: 8}}>{seg.map(k => <Text key={k} style={{fontFamily: F.m, fontSize: 13, color: c.ink}}><Text style={{color: segCol(k)}}>■ </Text>{k === 'none' ? 'Not rated' : RATE[k][0]} {R.rate[k]} ({pct(R, R.rate[k])}%)</Text>)}</Row>

    <Label>Pipeline</Label>
    {STAGES.map(st => <View key={st} style={s.pipe}>
      <Text style={{width: 82, fontFamily: F.m, fontSize: 14, color: c.ink}}>{st}</Text>
      <View style={[s.bar, {backgroundColor: c.field}]}><View style={{width: ((R.stage[st] || 0) / pipeMax * 100) + '%', height: '100%', borderRadius: 6, backgroundColor: st === 'Won' ? c.ok : st === 'Lost' ? '#adb5bd' : c.ink}} /></View>
      <Text style={{width: 30, textAlign: 'right', fontFamily: F.b, color: c.ink}}>{R.stage[st] || 0}</Text>
    </View>)}

    <Label>Hot leads</Label>
    {R.hot.length ? R.hot.slice(0, 8).map(k => <Option key={k.id} title={k.name || k.email || 'Lead'} sub={[k.org, k.note].filter(Boolean).join(' · ').slice(0, 90)} onPress={() => router.push(('/lead/' + k.id) as any)} />)
      : <P mute>No leads rated Hot yet.</P>}

    <View style={{gap: 10, marginTop: 22}}>
      <Btn label={busy ? 'Making the PDF…' : 'Share the report as a PDF'} onPress={pdf} disabled={busy} />
      <Row>
        <Btn flex kind="sec" label="Share summary" onPress={() => shareText(reportText(R), R.ev + ' report')} />
        <Btn flex kind="sec" label="Leads (CSV)" onPress={() => shareFile(name + '_leads.csv', reportCsv(R), 'text/csv', R.ev + ' leads')} />
      </Row>
    </View>
    <P mute style={{fontSize: 12, marginTop: 14, textAlign: 'center'}}>Made from the leads on this phone only.</P>
  </Screen>;
}

function Kpi({ big, label, bg, ink, sub, line }: { big: number | string; label: string; bg: string; ink: string; sub: string; line?: string }){
  return <View style={[s.kpi, {backgroundColor: bg, borderColor: line || bg}]}>
    <Text style={{color: ink, fontFamily: F.xb, fontSize: 30, letterSpacing: -1}}>{big}</Text>
    <Text style={{color: sub, fontFamily: F.m, fontSize: 12}}>{label}</Text>
  </View>;
}

const s = StyleSheet.create({
  kpis: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  kpi: {width: '48.5%', borderRadius: 18, padding: 14, borderWidth: 1},
  seg: {flexDirection: 'row', height: 14, borderRadius: 8, overflow: 'hidden', gap: 2},
  pipe: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4},
  bar: {flex: 1, height: 10, borderRadius: 6, overflow: 'hidden'},
});
