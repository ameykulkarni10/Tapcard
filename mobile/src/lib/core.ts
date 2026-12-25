// Tappio core: card data, link format, vCard, exports and parsers.
// Kept compatible with the web app, so card links, backups and CSVs work in both.

export const WEB_BASE = 'https://ameykulkarni10.github.io/Tapcard/';

export type Card = {
  id: string; label?: string; name?: string; title?: string; org?: string; tel?: string; wa?: string; email?: string; url?: string;
  adr?: string; li?: string; ig?: string; x?: string; bio?: string; t?: string; na?: string; ta?: string; oa?: string; c1?: string; c2?: string; logo?: string;
};
export type Rating = '' | 'hot' | 'warm' | 'cold';
export type LogEntry = { at: number; k: string; t: string };
export type Meeting = { id: string; at: number; dur?: number; lang?: string; text?: string; kind?: string; summary?: Summary };
export type Summary = { title?: string; summary: string; points: string[]; actions: string[]; amounts: string[]; dates: string[]; topics: string[]; rating?: Rating; followup?: string };
export type Contact = {
  id: string; at: number; name?: string; title?: string; org?: string; tel?: string; wa?: string; email?: string; url?: string; li?: string; ig?: string; x?: string; adr?: string; bio?: string;
  na?: string; ta?: string; oa?: string; event?: string; note?: string; rating?: Rating; stage?: string; src?: string; badge?: string; check?: boolean;
  remindAt?: number; remindSet?: number; style?: string; followedAt?: number; voice?: boolean; voiceText?: string; meetings?: Meeting[]; log?: LogEntry[];
};

// Fields carried in a card link (short keys keep the QR small)
export const F = ['name','title','org','tel','wa','email','url','adr','li','ig','x','bio','t','na','ta','oa','c1','c2'] as const;

// [id, label, gradient start, gradient end, text, subtext, brand colour]
export type Theme = [string, string, string, string, string, string, string];
export const THEMES: Theme[] = [
  ['titanium','Titanium','#e4e6ea','#a6a9b0','#151515','#4a4c50','#ff5b1f'],
  ['holo','Holo','#2a3aa8','#0a0824','#ffffff','#d2dbff','#5b7bff'],
  ['navy','Navy','#13397a','#050f24','#ffffff','#b9cdf0','#0b5cc4'],
  ['emerald','Emerald','#0d5a4a','#03241d','#ffffff','#cfe8dc','#0b5b4b'],
  ['onyx','Onyx','#2a2a2a','#050505','#ffffff','#b9b9b9','#111111'],
  ['pearl','Pearl','#fafaf8','#e1e3e0','#141816','#5f6763','#1d2522'],
  ['sapphire','Sapphire','#1d4fa8','#06122e','#ffffff','#c6d6f5','#1d4fa8'],
  ['rose','Rose gold','#f1c7b9','#b9766a','#3a1e19','#6b3d34','#b9766a'],
  ['sunset','Sunset','#ff7a59','#8e2a5c','#ffffff','#ffe6dc','#e2456b'],
  ['desert','Desert','#ecd9b8','#a8865a','#2e2213','#5e4a2f','#8a6a3e'],
  ['graphite','Graphite','#33373a','#121415','#ffffff','#c8f15a','#33373a'],
  ['ocean','Ocean','#10a0a8','#073a52','#ffffff','#d4f5f1','#0b5c78'],
  ['burgundy','Burgundy','#7a1a30','#26050d','#ffffff','#efcfa0','#6a1428'],
];
// Playful designs: flat colour, big display type and an illustration.
export type Fun = { label: string; bg: string; ink: string; sub: string; accent: string; font: 'sans' | 'serif'; deco: string };
export const FUN: Record<string, Fun> = {
  sunny:   {label: 'Sunny',   bg: '#f6d466', ink: '#141414', sub: '#3d3a2c', accent: '#ff6a2b', font: 'sans',  deco: 'blobs'},
  bloom:   {label: 'Bloom',   bg: '#d4552d', ink: '#fff6ec', sub: '#ffd9c4', accent: '#f5b930', font: 'serif', deco: 'flower'},
  kelp:    {label: 'Kelp',    bg: '#1f5a40', ink: '#9be3b5', sub: '#cfeedd', accent: '#9be3b5', font: 'sans',  deco: 'waves'},
  atelier: {label: 'Atelier', bg: '#0d0d0d', ink: '#f4efe6', sub: '#a9a49b', accent: '#c9a45b', font: 'serif', deco: 'letter'},
  arc:     {label: 'Arc',     bg: '#f1eee6', ink: '#111111', sub: '#5a5750', accent: '#111111', font: 'sans',  deco: 'arcs'},
  volt:    {label: 'Volt',    bg: '#0f0f0f', ink: '#c9f24d', sub: '#b8b8b8', accent: '#c9f24d', font: 'sans',  deco: 'burst'},
  juno:    {label: 'Juno',    bg: '#b9a7f7', ink: '#2a1a6e', sub: '#3d2f80', accent: '#5b3fe0', font: 'serif', deco: 'shapes'},
  saffron: {label: 'Saffron', bg: '#f2a93b', ink: '#2a1606', sub: '#5b3510', accent: '#fff4dc', font: 'serif', deco: 'sun'},
  marlowe: {label: 'Marlowe', bg: '#f7a6c8', ink: '#5a0f35', sub: '#7d2a52', accent: '#b0124f', font: 'serif', deco: 'zigzag'},
  field:   {label: 'Field',   bg: '#2f4fd8', ink: '#ffffff', sub: '#d3dcff', accent: '#ffffff', font: 'sans',  deco: 'dots'},
};
export const funOf = (p: Partial<Card>) => (p.t && FUN[p.t]) || null;
// A stable playful design for a lead's card, picked from its id
export const leadStyle = (c: {id: string; style?: string}) => { if(c.style && (FUN[c.style] || THEMES.some(t => t[0] === c.style))) return c.style; const k = Object.keys(FUN); let h = 0; for(const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return k[h % k.length]; };
export const leadCard = (c: Contact): Partial<Card> => ({name: c.name, title: c.title, org: c.org, tel: c.tel, email: c.email, url: c.url, t: leadStyle(c)});

const HEX = /^#[0-9a-f]{6}$/i;
export const isCustom = (p: Card) => p.t === 'custom' && HEX.test(p.c1 || '') && HEX.test(p.c2 || '');
const lum = (h: string) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export const mix = (a: string, b: string, t: number) => '#' + [0, 1, 2].map(i => { const x = parseInt(a.slice(1 + 2 * i, 3 + 2 * i), 16), y = parseInt(b.slice(1 + 2 * i, 3 + 2 * i), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); }).join('');
export function themeOf(p: Card): Theme {
  if(isCustom(p)){
    const c1 = p.c1!, c2 = p.c2!, light = lum(mix(c1, c2, .5)) > .42;
    return ['custom', 'Custom', c1, c2, light ? '#141816' : '#ffffff', light ? mix(c1, '#000000', .55) : mix(c1, '#ffffff', .72), light ? mix(c1, '#000000', .35) : c1];
  }
  const f = funOf(p); if(f) return [p.t!, f.label, f.bg, f.bg, f.ink, f.sub, f.accent];
  return THEMES.find(t => t[0] === p.t) || THEMES[0];
}

export const STAGES = ['New','Contacted','Meeting','Proposal','Won','Lost'];
export const RATE: Record<'hot'|'warm'|'cold', [string, string]> = {hot:['Hot','#d9480f'], warm:['Warm','#f59f00'], cold:['Cold','#4c6ef5']};
export const stageOf = (c: Contact) => STAGES.includes(c.stage || '') ? c.stage! : 'New';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const hasProfile = (p?: Partial<Card>) => !!(p && (p.name || p.email || p.tel));
export const initials = (n?: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
export const digits = (s?: string) => String(s || '').replace(/[^\d]/g, '');
export const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
export const fmtDate = (ts: number) => new Date(ts).toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
export const fmtWhen = (ts: number) => new Date(ts).toLocaleString(undefined, {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
export const fmtDur = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- UTF-8 + base64url (no reliance on TextEncoder/atob) ----------
function utf8(s: string): number[] {
  const out: number[] = [];
  for(const ch of s){
    let c = ch.codePointAt(0)!;
    if(c < 0x80) out.push(c);
    else if(c < 0x800) out.push(0xc0 | c >> 6, 0x80 | (c & 63));
    else if(c < 0x10000) out.push(0xe0 | c >> 12, 0x80 | (c >> 6 & 63), 0x80 | (c & 63));
    else out.push(0xf0 | c >> 18, 0x80 | (c >> 12 & 63), 0x80 | (c >> 6 & 63), 0x80 | (c & 63));
  }
  return out;
}
function fromUtf8(b: number[]): string {
  let s = '', i = 0;
  while(i < b.length){
    const x = b[i++];
    if(x < 0x80) s += String.fromCodePoint(x);
    else if(x < 0xe0) s += String.fromCodePoint((x & 31) << 6 | (b[i++] & 63));
    else if(x < 0xf0) s += String.fromCodePoint((x & 15) << 12 | (b[i++] & 63) << 6 | (b[i++] & 63));
    else s += String.fromCodePoint((x & 7) << 18 | (b[i++] & 63) << 12 | (b[i++] & 63) << 6 | (b[i++] & 63));
  }
  return s;
}
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64e(s: string){
  const b = utf8(s); let o = '';
  for(let i = 0; i < b.length; i += 3){
    const n = b[i] << 16 | (b[i + 1] ?? 0) << 8 | (b[i + 2] ?? 0);
    o += A[n >> 18 & 63] + A[n >> 12 & 63] + (i + 1 < b.length ? A[n >> 6 & 63] : '') + (i + 2 < b.length ? A[n & 63] : '');
  }
  return o;
}
export function b64d(s: string){
  s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b: number[] = []; let buf = 0, bits = 0;
  for(const ch of s){ const v = A.indexOf(ch); if(v < 0) throw new Error('bad'); buf = buf << 6 | v; bits += 6; if(bits >= 8){ bits -= 8; b.push(buf >> bits & 255); } }
  return fromUtf8(b);
}

// ---------- card link ----------
export function pack(p: Partial<Card>){ const o: Record<string, string> = {}; for(const f of F){ const v = (p as any)[f]; if(v && String(v).trim()) o[f] = String(v).trim(); } return b64e(JSON.stringify(o)); }
export function unpack(code: string): Partial<Card> | null {
  try{ const o = JSON.parse(b64d(code)); const p: any = {}; for(const f of F) if(typeof o[f] === 'string') p[f] = o[f].slice(0, f === 'bio' ? 200 : 120); return (p.name || p.email || p.tel) ? p : null; }catch(e){ return null; }
}
export const cardLink = (p: Partial<Card>) => WEB_BASE + '#c=' + pack(p);
export function fromUrl(text: string){ const m = String(text).match(/#c=([A-Za-z0-9_-]+)/); return m ? unpack(m[1]) : null; }

// ---------- links ----------
const handle = (s?: string) => String(s || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?[^/]+\//, '').replace(/\/$/, '');
export const http = (s: string) => /^https?:\/\//i.test(s) ? s : 'https://' + s;
export const href: Record<string, (v: string) => string> = {
  tel: v => 'tel:' + v.replace(/[^\d+]/g, ''),
  wa: v => 'https://wa.me/' + digits(v),
  email: v => 'mailto:' + v,
  url: v => http(v),
  adr: v => 'https://maps.google.com/?q=' + encodeURIComponent(v),
  li: v => http(/linkedin\.com/i.test(v) ? v.replace(/^https?:\/\//, '') : 'linkedin.com/in/' + handle(v)),
  ig: v => 'https://instagram.com/' + handle(v),
  x: v => 'https://x.com/' + handle(v),
};
export const showHandle = handle;

// ---------- vCard ----------
const ve = (s?: string) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
export function vcard(p: Partial<Contact & Card>){
  const parts = (p.name || '').trim().split(/\s+/), last = parts.length > 1 ? parts.pop()! : '', first = parts.join(' ');
  const L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + ve(last) + ';' + ve(first) + ';;;', 'FN:' + ve(p.name || p.email || p.tel)];
  if(p.org) L.push('ORG:' + ve(p.org));
  if(p.title) L.push('TITLE:' + ve(p.title));
  if(p.tel) L.push('TEL;TYPE=CELL:' + ve(p.tel));
  if(p.wa && digits(p.wa) !== digits(p.tel)) L.push('TEL;TYPE=WHATSAPP:' + ve(p.wa));
  if(p.email) L.push('EMAIL;TYPE=WORK:' + ve(p.email));
  if(p.url) L.push('URL:' + ve(http(p.url)));
  if(p.li) L.push('URL;TYPE=LinkedIn:' + ve(href.li(p.li)));
  if(p.ig) L.push('URL;TYPE=Instagram:' + ve(href.ig(p.ig)));
  if(p.x) L.push('URL;TYPE=X:' + ve(href.x(p.x)));
  if(p.adr) L.push('ADR;TYPE=WORK:;;' + ve(p.adr) + ';;;;');
  const note = [[p.na, p.ta, p.oa].filter(Boolean).join(' — '), p.bio, p.event && ('Met at ' + p.event), p.note].filter(Boolean).join('\n');
  if(note) L.push('NOTE:' + ve(note));
  L.push('END:VCARD'); return L.join('\r\n');
}
const un = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
export function parseV(t: string): Partial<Contact> | null {
  if(!/BEGIN:VCARD/i.test(t)) return null;
  const p: any = {};
  for(const l of t.replace(/\r\n[ \t]/g, '').split(/\r?\n/)){
    const i = l.indexOf(':'); if(i < 0) continue;
    const k = l.slice(0, i).toUpperCase(), b = k.split(';')[0], v = un(l.slice(i + 1));
    if(b === 'FN') p.name = v; else if(b === 'ORG') p.org = v.split(';')[0]; else if(b === 'TITLE') p.title = v;
    else if(b === 'TEL' && !p.tel) p.tel = v; else if(b === 'EMAIL' && !p.email) p.email = v;
    else if(b === 'URL'){ if(/LINKEDIN/.test(k) || /linkedin\.com/i.test(v)) p.li = v; else if(!p.url) p.url = v; }
  }
  return (p.name || p.email || p.tel) ? p : null;
}

// ---------- paper card text (from on-device text recognition) ----------
export const TITLE_RX = /\b(manager|director|engineer|officer|head|lead|specialist|executive|ceo|cto|cfo|coo|founder|co-founder|consultant|analyst|coordinator|associate|president|partner|designer|developer|assistant|supervisor|architect|administrator|representative|advisor|chairman|owner|sales|marketing|accountant|agent)\b/i;
export const ORG_RX = /\b(llc|l\.l\.c|fz-?llc|fze|fzco|ltd|limited|inc|corp|group|company|co\.|trading|solutions|technologies|technology|services|holding|holdings|enterprises|industries|international|consulting|bank|properties|establishment|est\.|centre|center|events)\b/i;
export function parseCardText(text: string): Partial<Contact> {
  const lines = text.split(/\n+/).map(l => l.replace(/[|•·]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(l => l.length > 1);
  const all = lines.join('\n'), p: Partial<Contact> = {};
  const em = all.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i); if(em) p.email = em[0];
  const ph = all.match(/(?:\+|00)?\d[\d\s().-]{7,}\d/g);
  if(ph){ const best = ph.map(s => s.trim()).sort((a, b) => (Number(/^\+|^00/.test(b)) - Number(/^\+|^00/.test(a))) || digits(b).length - digits(a).length)[0]; p.tel = best.replace(/^00/, '+'); }
  const web = all.match(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|ae|net|org|io|co|me|biz|info|sa|uk|in)(?:\/[^\s]*)?/gi);
  if(web){ const w = web.find(u => !p.email || !p.email.toLowerCase().includes(u.toLowerCase().replace(/^https?:\/\/(www\.)?/, ''))); if(w) p.url = w; }
  const plain = lines.filter(l => !/@|\d{3}|www\.|https?:|\.com\b|\.ae\b/i.test(l));
  p.title = plain.find(l => TITLE_RX.test(l) && l.split(' ').length <= 7) || '';
  p.org = plain.find(l => ORG_RX.test(l) && l !== p.title) || '';
  p.name = plain.find(l => l !== p.title && l !== p.org && /^[A-Za-z][A-Za-z.'-]*(\s+[A-Za-z][A-Za-z.'-]*){1,3}$/.test(l) && !TITLE_RX.test(l) && !ORG_RX.test(l)) || '';
  if(p.name && p.name === p.name.toUpperCase()) p.name = p.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  if(!p.org && p.email){ const dom = p.email.split('@')[1].split('.')[0]; if(!/gmail|hotmail|yahoo|outlook|icloud|live/i.test(dom)) p.org = dom.charAt(0).toUpperCase() + dom.slice(1); }
  return p;
}

// ---------- event badges ----------
const KEEP = new Set(['LLC','L.L.C','FZE','FZCO','FZ-LLC','DMCC','PJSC','PLC','LTD','INC','CO','UAE','KSA','USA','UK','CEO','CTO','CFO','COO','CMO','CIO','VP','SVP','EVP','GM','MD','HR','IT','PR','AI','IOT','B2B','B2C']);
export const titleCase = (s?: string) => s && s === s.toUpperCase() && /[A-Z]/.test(s) ? s.split(/(\s+)/).map(w => KEEP.has(w.replace(/[.,]$/, '')) ? w : w.toLowerCase().replace(/(^|['-])\p{L}/gu, m => m.toUpperCase())).join('') : (s || '');
export const capName = (s?: string) => s && (s === s.toLowerCase() || s === s.toUpperCase()) ? s.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase()) : (s || '');
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, PHONE = /^(?:\+|00)?\d[\d\s().-]{6,}\d$/;
export type BadgeResult = { p: Partial<Contact> & { country?: string }; id: string };
export function parseBadge(raw: string): BadgeResult {
  const text = String(raw || '').trim(); let p: any = fromUrl(text) || parseV(text);
  if(p) return {p, id: ''};
  if(/^MECARD:/i.test(text)){
    p = {};
    for(const part of text.slice(7).split(/(?<!\\);/)){
      const i = part.indexOf(':'); if(i < 0) continue;
      const k = part.slice(0, i).toUpperCase(), v = part.slice(i + 1).replace(/\\(.)/g, '$1');
      if(k === 'N') p.name = v.includes(',') ? v.split(',').reverse().join(' ').trim() : v; else if(k === 'ORG') p.org = v; else if(k === 'TEL' && !p.tel) p.tel = v; else if(k === 'EMAIL' && !p.email) p.email = v; else if(k === 'URL') p.url = v; else if(k === 'TITLE') p.title = v;
    }
    return {p, id: ''};
  }
  const pick = (o: Record<string, any>, keys: string[]) => { for(const k of Object.keys(o)) if(keys.includes(k.toLowerCase().replace(/[^a-z]/g, ''))){ const v = o[k]; if(v != null && String(v).trim()) return String(v).trim(); } return ''; };
  const fromObj = (o: Record<string, any>): BadgeResult => {
    const first = pick(o, ['firstname','fname','first','givenname']), last = pick(o, ['lastname','lname','ln','last','surname','familyname']);
    let name = pick(o, ['name','fullname','fn','displayname','attendee','visitor']);
    if(!name || (last && !/\s/.test(name) && name !== last)) name = [name || first, last].filter(Boolean).join(' ');
    return {p: {name: titleCase(name), org: titleCase(pick(o, ['company','org','organization','organisation','companyname','employer'])),
      title: pick(o, ['title','jobtitle','designation','position','role']), email: pick(o, ['email','emailaddress','mail']), tel: pick(o, ['phone','mobile','tel','telephone','phonenumber','mobilenumber']),
      country: pick(o, ['country','countryname'])}, id: pick(o, ['id','badgeid','badge','barcode','regid','registrationid','visitorid','attendeeid','code','uid'])};
  };
  if(/^\s*\{/.test(text)){ try{ return fromObj(JSON.parse(text)); }catch(e){} }
  if(/^https?:\/\//i.test(text)){
    try{ const q = text.split('?')[1]?.split('#')[0] || '', o: Record<string, string> = {}; for(const kv of q.split('&')){ if(!kv) continue; const [k, v = ''] = kv.split('='); o[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); }
      const r = fromObj(o); if(r.p.name || r.p.email) return r; return {p: {}, id: r.id || text}; }catch(e){}
  }
  const parts = text.split(/\r?\n|\||\^|\t|;|(?<=\S),(?=\S)/).map(s => s.trim()).filter(Boolean);
  if(parts.length === 1 && /^[A-Z0-9-]{3,}$/i.test(parts[0]) && !/[a-z]{4,}/i.test(parts[0].replace(/\d/g, ''))) return {p: {}, id: parts[0]};
  p = {}; let id = ''; const words: string[] = [];
  for(const s of parts){
    if(!p.email && EMAIL.test(s)) p.email = s.match(EMAIL)![0];
    else if(!p.tel && PHONE.test(s)) p.tel = s;
    else if(!id && /^[A-Z0-9-]{4,}$/i.test(s) && /\d/.test(s)) id = s;
    else if(/\p{L}/u.test(s)) words.push(s);
  }
  if(words.length >= 2 && !/\s/.test(words[0]) && !/\s/.test(words[1]) && !ORG_RX.test(words[1])){ p.name = titleCase(words[0] + ' ' + words[1]); words.splice(0, 2); }
  else if(words.length) p.name = titleCase(words.shift());
  for(const w of words){ if(!p.title && TITLE_RX.test(w)) p.title = titleCase(w); else if(!p.org) p.org = titleCase(w); }
  return {p, id};
}

// ---------- CSV / CRM exports ----------
const split = (n?: string) => { const p = (n || '').trim().split(/\s+/); return p.length > 1 ? [p.slice(0, -1).join(' '), p[p.length - 1]] : [p[0] || '', '']; };
const leadNote = (c: Contact) => [c.event && 'Met at ' + c.event, c.note, c.meetings?.length ? c.meetings[c.meetings.length - 1].summary?.summary : ''].filter(Boolean).join(' · ');
const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\r\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
type Crm = { label: string; col: string; sub: string; head: string[]; row: (c: Contact) => unknown[] };
export const CRMS: Record<string, Crm> = {
  hubspot: {label:'HubSpot', col:'#ff7a59', sub:'Contacts → Import → File from computer',
    head:['First Name','Last Name','Email','Phone Number','Company Name','Job Title','Website URL','Lead Status','Lifecycle Stage','Message'],
    row:c => { const [f, l] = split(c.name), st = stageOf(c); return [f, l, c.email, c.tel, c.org, c.title, c.url, ({New:'New',Contacted:'Attempted to contact',Meeting:'Connected',Proposal:'Open deal',Won:'Open deal',Lost:'Unqualified'} as any)[st], ({Won:'Customer',Proposal:'Opportunity'} as any)[st] || 'Lead', leadNote(c)]; }},
  salesforce: {label:'Salesforce', col:'#00a1e0', sub:'Setup → Data Import Wizard → Leads',
    head:['First Name','Last Name','Company','Title','Email','Phone','Website','Lead Source','Lead Status','Rating','Description'],
    row:c => { const [f, l] = split(c.name); return [f, l || f, c.org || '[not provided]', c.title, c.email, c.tel, c.url, 'Trade Show', ({New:'Open - Not Contacted',Contacted:'Working - Contacted',Meeting:'Working - Contacted',Proposal:'Working - Contacted',Won:'Closed - Converted',Lost:'Closed - Not Converted'} as any)[stageOf(c)], c.rating ? RATE[c.rating][0] : '', leadNote(c)]; }},
  zoho: {label:'Zoho CRM', col:'#e42527', sub:'Leads → Import Leads → From file',
    head:['First Name','Last Name','Company','Designation','Email','Phone','Website','Lead Source','Lead Status','Description'],
    row:c => { const [f, l] = split(c.name); return [f, l || f, c.org, c.title, c.email, c.tel, c.url, 'Trade Show', ({New:'Not Contacted',Contacted:'Contacted',Meeting:'Pre-Qualified',Proposal:'Pre-Qualified',Won:'Pre-Qualified',Lost:'Lost Lead'} as any)[stageOf(c)], leadNote(c)]; }},
  dynamics: {label:'Dynamics 365', col:'#002050', sub:'Leads → Import from Excel/CSV',
    head:['Topic','First Name','Last Name','Company Name','Job Title','Email','Business Phone','Website','Lead Source','Rating','Description'],
    row:c => { const [f, l] = split(c.name); return [(c.event ? c.event + ' — ' : '') + (c.org || c.name || 'Lead'), f, l || f, c.org, c.title, c.email, c.tel, c.url, 'Trade Show', c.rating ? RATE[c.rating][0] : '', leadNote(c)]; }},
  pipedrive: {label:'Pipedrive', col:'#1a1a1a', sub:'Leads Inbox → Import data → Spreadsheet',
    head:['Lead - Title','Person - Name','Person - Email','Person - Phone','Organization - Name','Lead - Labels','Note - Content'],
    row:c => [(c.org || c.name) + (c.event ? ' — ' + c.event : ''), c.name, c.email, c.tel, c.org, c.rating ? RATE[c.rating][0] : '', leadNote(c)]},
  sheet: {label:'Excel / Google Sheets', col:'#188038', sub:'All fields, including stage and rating',
    head:['Name','Job title','Company','Phone','Email','Website','LinkedIn','Where met','Rating','Stage','Note','Saved','Follow up','Followed up'],
    row:c => [c.name, c.title, c.org, c.tel, c.email, c.url, c.li, c.event, c.rating ? RATE[c.rating][0] : '', stageOf(c), c.note, new Date(c.at).toLocaleString(), c.remindAt ? new Date(c.remindAt).toLocaleDateString() : '', c.followedAt ? new Date(c.followedAt).toLocaleDateString() : '']},
};
export const toCsv = (head: string[], rows: unknown[][]) => '\ufeff' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');
export const crmCsv = (key: string, list: Contact[]) => toCsv(CRMS[key].head, list.map(CRMS[key].row));

// ---------- calendar ----------
const icsEsc = (s?: string) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const stamp = (d: Date) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
export function reminderIcs(c: Contact, when: Date){
  const start = new Date(when); start.setHours(9, 0, 0, 0);
  const end = new Date(start.getTime() + 30 * 60000);
  const desc = [c.title && c.org ? c.title + ', ' + c.org : c.title || c.org, c.tel, c.email, c.event && 'Met at ' + c.event, c.note].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tappio//EN','BEGIN:VEVENT','UID:' + uid() + '@tapcard','DTSTAMP:' + stamp(new Date()),'DTSTART:' + stamp(start),'DTEND:' + stamp(end),
    'SUMMARY:' + icsEsc('Follow up with ' + (c.name || 'contact')),'DESCRIPTION:' + icsEsc(desc),
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:' + icsEsc('Follow up with ' + (c.name || 'contact')),'TRIGGER:-PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}

// ---------- follow-up templates ----------
export type Template = { id: string; name: string; text: string };
export const DEFAULT_TPL: Template[] = [
  {id:'t1', name:'Nice to meet you', text:'Hi {first}, it was great meeting you{at_event}. Here is my digital card so you have my details:\n{mycard}\n\nBest regards,\n{myname}'},
  {id:'t2', name:'Set up a call', text:'Hi {first}, thanks again for the chat{at_event}. Would you have 20 minutes next week for a quick call to continue our discussion?\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t3', name:'Send details', text:'Hi {first}, as promised, here are more details on what we discussed{at_event}. Happy to answer any questions.\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t4', name:'عربي', text:'مرحباً {first}، سعدت بلقائك{at_event_ar}. هذه بطاقتي الرقمية:\n{mycard}\n\nمع أطيب التحيات،\n{myname}'},
];
export const fillTemplate = (t: string, c: Contact, me: Card) => t
  .replace(/\{first\}/g, (c.name || '').split(' ')[0] || 'there').replace(/\{name\}/g, c.name || '').replace(/\{company\}/g, c.org || '')
  .replace(/\{at_event\}/g, c.event ? ' at ' + c.event : '').replace(/\{at_event_ar\}/g, c.event ? ' في ' + c.event : '')
  .replace(/\{event\}/g, c.event || '').replace(/\{myname\}/g, me.name || '').replace(/\{mycard\}/g, hasProfile(me) ? cardLink(me) : '');

// ---------- lead sources ----------
export const SRC: Record<string, string> = {qr:'Scanned Tappio QR', paper:'Scanned paper card', badge:'Scanned event badge', kiosk:'Signed up at the kiosk', meet:'Added after a meeting', manual:'Added'};
