// Post-event report: one page per event for your manager, as a PDF, a text summary or a CSV.
// Ported from the web app so both produce the same report.
import { Card, Contact, RATE, SRC, STAGES, dayStart, hasProfile, stageOf, toCsv } from './core';

export type Report = ReturnType<typeof reportData>;
export type EventSummary = { name: string; count: number; from: number; to: number };

export function eventList(contacts: Contact[]): EventSummary[] {
  const m = new Map<string, Contact[]>();
  for(const c of contacts) if(c.event) m.set(c.event, [...(m.get(c.event) || []), c]);
  return [...m.entries()].map(([name, L]) => ({name, count: L.length, from: Math.min(...L.map(c => c.at)), to: Math.max(...L.map(c => c.at))})).sort((a, b) => b.to - a.to);
}

export function reportData(ev: string, contacts: Contact[], cards: Card[]){
  const L = contacts.filter(c => c.event === ev), me: Partial<Card> = cards.find(hasProfile) || {};
  const days: Record<number, number> = {}; for(const c of L){ const d = dayStart(new Date(c.at)); days[d] = (days[d] || 0) + 1; }
  const dayList = Object.entries(days).map(([d, n]) => [+d, n] as [number, number]).sort((a, b) => a[0] - b[0]);
  const by = (f: (c: Contact) => string) => L.reduce((o, c) => (o[f(c)] = (o[f(c)] || 0) + 1, o), {} as Record<string, number>);
  const rate = by(c => c.rating || 'none'), stage = by(c => stageOf(c)), src = by(c => c.src || 'manual');
  const followed = L.filter(c => c.followedAt).length, meetings = L.reduce((n, c) => n + (c.meetings || []).filter(m => m.kind !== 'all').length, 0);
  const orgs = by(c => (c.org || '').trim()); delete orgs[''];
  const hot = L.filter(c => c.rating === 'hot').sort((a, b) => STAGES.indexOf(stageOf(b)) - STAGES.indexOf(stageOf(a)) || b.at - a.at);
  const hours = Array(24).fill(0); for(const c of L) hours[new Date(c.at).getHours()]++;
  const peak = hours.indexOf(Math.max(...hours));
  return {ev, L, me, dayList, rate, stage, src, followed, meetings, orgs: Object.entries(orgs).sort((a, b) => b[1] - a[1]), hot, peak, from: Math.min(...L.map(c => c.at)), to: Math.max(...L.map(c => c.at))};
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'} as any)[ch]);
const hourLbl = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, {hour: 'numeric'});
export const pct = (R: Report, x: number) => R.L.length ? Math.round(x / R.L.length * 100) : 0;
export function dateRange(R: Report){
  return new Date(R.from).toDateString() === new Date(R.to).toDateString() ? new Date(R.from).toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'})
    : new Date(R.from).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}) + ' – ' + new Date(R.to).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'});
}

const CSS = `
:root{--ink:#111;--mute:#666;--line:#e3e3e0;--field:#f1f1ef;--dark:#111;--or:#ff5b1f}
*{box-sizing:border-box}body{margin:0;padding:28px 30px;font-family:-apple-system,Roboto,'Segoe UI',Helvetica,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4;margin:12mm}
.rp h4{break-after:avoid}.rp-t,.rp-two,.rp-pipe,.rp-days{break-inside:avoid}.rp-t tr{break-inside:avoid}
.rp{color:var(--ink)}
.rp-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:16px}
.rp-hd small{color:var(--or);font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:11px}.rp-hd h2{margin:4px 0;font-size:clamp(24px,5vw,34px);line-height:1.05}.rp-hd p{margin:0;color:var(--mute);font-size:14px}
.rp-logo{font-weight:800;font-size:20px;letter-spacing:-.04em}.rp-logo i{font-style:normal;color:var(--or)}
.rp-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.rp-kpi div{border:1px solid var(--line);border-radius:16px;padding:12px}.rp-kpi b{display:block;font-size:30px;font-weight:800;letter-spacing:-.04em;line-height:1.1}.rp-kpi span{font-size:12px;color:var(--mute)}
.rp-kpi .dk{background:var(--dark);border-color:var(--dark);color:#fff}.rp-kpi .dk span{color:#bdbdbb}.rp-kpi .ho{background:var(--or);border-color:var(--or);color:#fff}.rp-kpi .ho span{color:#ffe0d3}

.rp h4{margin:20px 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}
.rp-seg{display:flex;height:14px;border-radius:8px;overflow:hidden;gap:2px}.rp-seg i{display:block}
.rp-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:13px}.rp-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
.rp-days{display:flex;align-items:flex-end;gap:8px;height:130px;padding-top:16px}
.rp-days div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;min-width:0}
.rp-days i{display:block;width:100%;max-width:46px;background:var(--or);border-radius:6px 6px 2px 2px}.rp-days em{font-style:normal;font-size:12px;font-weight:700}.rp-days span{font-size:11px;color:var(--mute);white-space:nowrap}
.rp-pipe div{display:grid;grid-template-columns:84px 1fr 30px;align-items:center;gap:10px;font-size:14px;padding:3px 0}
.rp-pipe span:nth-child(2){height:10px;background:var(--field);border-radius:6px;overflow:hidden}.rp-pipe i{display:block;height:100%;background:var(--dark);border-radius:6px}.rp-pipe em{font-style:normal;font-weight:700;text-align:right}
.rp-two{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.rp-ul{list-style:none;margin:0;padding:0}.rp-ul li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px}
.rp-note{font-size:13px;color:var(--mute);margin:8px 0 0}
.rp-t{width:100%;border-collapse:collapse;font-size:13px}.rp-t th{text-align:left;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.08em;padding:6px 6px 6px 0;border-bottom:1px solid var(--line)}
.rp-t td{padding:8px 6px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}.rp-t small{color:var(--mute)}
.rp-ft{margin:20px 0 0;font-size:11px;color:var(--mute)}
`;

export function reportHtml(R: Report){
  const n = R.L.length, p = (x: number) => pct(R, x);
  const maxDay = Math.max(1, ...R.dayList.map(d => d[1]));
  const bars = R.dayList.length > 1 ? '<div class="rp-days">' + R.dayList.map(([d, v]) => '<div><em>' + v + '</em><i style="height:' + Math.max(6, v / maxDay * 100) + '%"></i><span>' + esc(new Date(d).toLocaleDateString(undefined, {weekday: 'short', day: 'numeric'})) + '</span></div>').join('') + '</div>' : '';
  const seg = ([['hot', RATE.hot], ['warm', RATE.warm], ['cold', RATE.cold], ['none', ['Not rated', '#c9c9c6']]] as [string, [string, string]][]).filter(([k]) => R.rate[k]);
  const pipeMax = Math.max(1, ...STAGES.map(s => R.stage[s] || 0));
  const body = '<div class="rp">' +
    '<div class="rp-hd"><div><small>Event report</small><h2>' + esc(R.ev) + '</h2><p>' + esc(dateRange(R)) + (R.me.name ? ' · ' + esc(R.me.name) : '') + (R.me.org ? ', ' + esc(R.me.org) : '') + '</p></div><span class="rp-logo">tapp<i>io</i></span></div>' +
    '<div class="rp-kpi"><div class="dk"><b>' + n + '</b><span>Leads captured</span></div><div class="ho"><b>' + (R.rate.hot || 0) + '</b><span>Hot leads</span></div><div><b>' + R.meetings + '</b><span>Meetings</span></div><div><b>' + p(R.followed) + '%</b><span>Followed up</span></div></div>' +
    '<h4>Lead quality</h4><div class="rp-seg">' + seg.map(([k, [, col]]) => '<i style="flex:' + R.rate[k] + ';background:' + col + '"></i>').join('') + '</div><div class="rp-leg">' + seg.map(([k, [l, col]]) => '<span><i style="background:' + col + '"></i>' + esc(l) + ' ' + R.rate[k] + ' (' + p(R.rate[k]) + '%)</span>').join('') + '</div>' +
    (bars ? '<h4>Leads per day</h4>' + bars : '') +
    '<h4>Pipeline</h4><div class="rp-pipe">' + STAGES.map(s => '<div><span>' + s + '</span><span><i style="width:' + ((R.stage[s] || 0) / pipeMax * 100) + '%' + (s === 'Won' ? ';background:#2fb36d' : s === 'Lost' ? ';background:#adb5bd' : '') + '"></i></span><em>' + (R.stage[s] || 0) + '</em></div>').join('') + '</div>' +
    '<div class="rp-two"><div><h4>How leads were captured</h4><ul class="rp-ul">' + Object.entries(R.src).sort((a, b) => b[1] - a[1]).map(([k, v]) => '<li><span>' + esc(SRC[k] || 'Added') + '</span><b>' + v + '</b></li>').join('') + '</ul>' +
    (n > 2 ? '<p class="rp-note">Busiest hour: <b>' + esc(hourLbl(R.peak)) + '</b></p>' : '') + '</div>' +
    '<div><h4>Top companies</h4><ul class="rp-ul">' + (R.orgs.length ? R.orgs.slice(0, 6).map(([o, v]) => '<li><span>' + esc(o) + '</span><b>' + v + '</b></li>').join('') : '<li><span>No company names captured</span></li>') + '</ul></div></div>' +
    '<h4>Hot leads</h4>' + (R.hot.length ? '<table class="rp-t"><tr><th>Name</th><th>Company</th><th>Stage</th><th>Note</th></tr>' + R.hot.slice(0, 15).map(c => '<tr><td><b>' + esc(c.name || c.email || '') + '</b>' + (c.title ? '<br><small>' + esc(c.title) + '</small>' : '') + '</td><td>' + esc(c.org || '') + '</td><td>' + esc(stageOf(c)) + '</td><td>' + esc((c.note || c.meetings?.slice(-1)[0]?.summary?.summary || '').slice(0, 110)) + '</td></tr>').join('') + '</table>' + (R.hot.length > 15 ? '<p class="rp-note">+ ' + (R.hot.length - 15) + ' more hot leads</p>' : '') : '<p class="rp-note">No leads rated Hot yet.</p>') +
    '<p class="rp-ft">Made with Tappio on ' + esc(new Date().toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})) + '. Data from this phone only.</p></div>';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(R.ev) + ' - Tappio report</title><style>' + CSS + '</style></head><body>' + body + '</body></html>';
}

export function reportText(R: Report){
  const n = R.L.length;
  return [R.ev + ': event report', '', n + ' leads · ' + (R.rate.hot || 0) + ' hot · ' + (R.rate.warm || 0) + ' warm · ' + (R.rate.cold || 0) + ' cold', R.meetings + ' meetings · ' + R.followed + ' followed up so far',
    '', 'Pipeline: ' + STAGES.filter(s => R.stage[s]).map(s => s + ' ' + R.stage[s]).join(', '),
    R.hot.length ? '\nHot leads:\n' + R.hot.slice(0, 15).map(c => '• ' + [c.name, c.org].filter(Boolean).join(', ') + (c.note ? ': ' + c.note.slice(0, 80) : '')).join('\n') : ''].join('\n').trim();
}

export function reportCsv(R: Report){
  return toCsv(['Name', 'Job title', 'Company', 'Phone', 'Email', 'Rating', 'Stage', 'Note', 'How captured', 'Saved'],
    R.L.map(c => [c.name, c.title, c.org, c.tel, c.email, c.rating ? RATE[c.rating][0] : '', stageOf(c), c.note, SRC[c.src || 'manual'] || 'Added', new Date(c.at).toISOString()]));
}
