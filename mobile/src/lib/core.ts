// Tappio core: card data, link format, vCard, exports and parsers.
// Kept compatible with the web app, so card links, backups and CSVs work in both.

export const WEB_BASE = 'https://tappio.web01labs.com/c/';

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
// Card designs. Each one combines an animated art style (motif) with a palette, a typeface and a layout.
// [id, label, collection, motif, bg, ink, sub, accent, a2, a3, font, layout, foil?]
export type Fun = { id: string; label: string; cat: string; motif: string; bg: string; ink: string; sub: string; accent: string; a2: string; a3: string; font: 'sans' | 'serif' | 'inter'; layout: 'bold' | 'classic' | 'brutal'; foil?: boolean };
const D: [string, string, string, string, string, string, string, string, string, string, Fun['font'], Fun['layout'], boolean?][] = [
  // Playful
  ['sunny','Sunny','Playful','blobs','#f6d466','#141414','#3d3a2c','#ff6a2b','#3a6ff7','#9be15d','sans','bold'],
  ['mint','Mint pals','Playful','blobs','#bfeedd','#0f3d2e','#2c5b4a','#ff7aa8','#6a5cff','#ffd23f','sans','bold'],
  ['grape','Grape','Playful','blobs','#7b5cff','#ffffff','#e3dcff','#ffcf3f','#ff6aa6','#44e0b0','sans','bold'],
  ['peach','Peach','Playful','blobs','#ffc8a8','#3b1d10','#6b3a24','#2f6bff','#ff4d6d','#ffe14d','serif','bold'],
  ['gberry','Gummy berry','Playful','gummy','#ff5fa2','#ffffff','#ffe1ef','#ff9ccb','#ffd1e6','#c2185b','sans','bold'],
  ['glime','Gummy lime','Playful','gummy','#b6ff5c','#14320a','#2e5a1a','#7be02d','#e6ffc7','#3c8c12','sans','bold'],
  ['gsky','Gummy sky','Playful','gummy','#5cc8ff','#06223a','#13456b','#9fe1ff','#e3f6ff','#1b6fb3','sans','bold'],
  ['volt','Volt','Playful','burst','#0f0f0f','#c9f24d','#b8b8b8','#c9f24d','#0f0f0f','#ffffff','sans','bold'],
  ['pop','Pop','Playful','burst','#ff3d7f','#ffffff','#ffe1ec','#ffe14d','#ff3d7f','#111111','sans','bold'],
  ['electric','Electric','Playful','burst','#2b2bff','#ffffff','#d6d6ff','#ff5bd6','#2b2bff','#ffffff','sans','bold'],
  ['citrus','Citrus','Playful','burst','#ffe14d','#111111','#3b3510','#ff6a2b','#ffe14d','#111111','sans','bold'],
  ['memphis','Memphis','Playful','zigzag','#fff6d6','#111111','#4a4535','#ff5bd6','#2bd1ff','#ffd23f','sans','bold'],
  ['marlowe','Marlowe','Playful','zigzag','#f7a6c8','#5a0f35','#7d2a52','#b0124f','#5a0f35','#ffffff','serif','bold'],
  ['juno','Juno','Playful','shapes','#b9a7f7','#2a1a6e','#3d2f80','#5b3fe0','#2a1a6e','#ffffff','serif','bold'],
  // Holo & Glass
  ['aurora','Aurora','Holo & Glass','orbs','#0b0b2a','#ffffff','#c9c9ff','#ff5bd6','#3de0ff','#7a5cff','inter','classic',true],
  ['prism','Prism','Holo & Glass','orbs','#f3f0ff','#141414','#4a4560','#ffb3e6','#a0e7ff','#c9b6ff','inter','classic',true],
  ['lava','Lava','Holo & Glass','orbs','#1a0505','#ffffff','#ffd2c2','#ff4d12','#ffb000','#ff2d6b','inter','classic',true],
  ['northern','Northern lights','Holo & Glass','orbs','#04131a','#ffffff','#c2f5ea','#2affc6','#3d8bff','#b44dff','inter','classic',true],
  ['glass','Sunset glass','Holo & Glass','glass','#ff7a3d','#ffffff','#fff0e6','#7a2cff','#ff3d7f','#ffd23f','inter','classic'],
  ['oglass','Ocean glass','Holo & Glass','glass','#00c2ff','#ffffff','#e3f7ff','#0047ff','#00ffd5','#7a5cff','inter','classic'],
  ['fglass','Forest glass','Holo & Glass','glass','#2ecc71','#ffffff','#e6fff0','#0b6e4f','#c8ff5c','#00a3a3','inter','classic'],
  ['rglass','Rose glass','Holo & Glass','glass','#ff9a9e','#ffffff','#fff0f3','#a18cd1','#fbc2eb','#ff6a88','inter','classic'],
  // Luxe
  ['noir','Noir','Luxe','deco','#0d0d0d','#f4efe6','#a9a49b','#c9a45b','#7d6633','#f4efe6','serif','classic',true],
  ['edeco','Emerald deco','Luxe','deco','#0f3b2e','#f4ecd8','#b9c7b8','#d4b26a','#8a7440','#f4ecd8','serif','classic',true],
  ['ndeco','Navy deco','Luxe','deco','#0d1b3d','#f1ebdd','#aeb8cf','#d4b26a','#8a7440','#f1ebdd','serif','classic',true],
  ['bdeco','Burgundy deco','Luxe','deco','#3d0c1a','#f6e7d0','#d9b8a8','#e8c37a','#9a7a3e','#f6e7d0','serif','classic',true],
  ['titanium','Titanium','Luxe','metal','#e4e6ea','#151515','#4a4c50','#ff5b1f','#a6a9b0','#f8f9fb','inter','classic'],
  ['graphite','Graphite','Luxe','metal','#3a3d40','#ffffff','#c8ccd0','#c8f15a','#121415','#6a6e72','inter','classic'],
  ['gold','Gold','Luxe','metal','#f3d98a','#2a1d05','#5c4512','#7a4b00','#b88a2c','#fff4cf','serif','classic',true],
  ['rosegold','Rose gold','Luxe','metal','#f1c7b9','#3a1e19','#6b3d34','#8c3f33','#b9766a','#ffe8df','serif','classic'],
  ['chrome','Chrome blue','Luxe','metal','#cfd9e6','#0d1b2a','#3a4d66','#1f6fff','#6f86a6','#f5f8fc','inter','classic'],
  // Retro
  ['seventies','70s stripes','Retro','stripes','#fff1db','#3a2212','#6b4a30','#e8541f','#f5a623','#8c3b12','serif','bold'],
  ['rteal','Retro teal','Retro','stripes','#0f4c5c','#fff3e0','#cfe3e6','#e36414','#fb8b24','#9a031e','serif','bold'],
  ['rsun','Retro sunset','Retro','stripes','#2a1740','#ffe3b3','#d9c3e6','#ff5e5b','#ffb347','#ff2e93','sans','bold'],
  ['lilac','Y2K lilac','Retro','checker','#cdb4ff','#2a1a6e','#3d2f80','#ffffff','#ff7ad9','#2a1a6e','sans','bold'],
  ['race','Race day','Retro','checker','#111111','#ffffff','#bdbdbd','#ffffff','#ff3b30','#ffffff','sans','bold'],
  ['mintcheck','Mint check','Retro','checker','#c8f5e1','#0b3d2c','#2c6b55','#ffffff','#ff6a2b','#0b3d2c','serif','bold'],
  ['glitch','Glitch','Retro','glitch','#0a0a0a','#ffffff','#9a9a9a','#ff2d55','#00e5ff','#ffffff','sans','bold'],
  ['glitchl','Glitch light','Retro','glitch','#f2f2f2','#111111','#555555','#ff2d55','#00b7ff','#111111','sans','bold'],
  ['arcade','Arcade','Retro','glitch','#1b0f3b','#fdf16b','#c6b8ff','#ff3cac','#2bd2ff','#fdf16b','sans','bold'],
  // Nature
  ['kelp','Kelp','Nature','waves','#1f5a40','#9be3b5','#cfeedd','#9be3b5','#2f7a58','#cfeedd','sans','bold'],
  ['lagoon','Lagoon','Nature','waves','#0e7c86','#e6fffb','#bff3ee','#ffd166','#7fe0d6','#e6fffb','sans','bold'],
  ['tide','Midnight tide','Nature','waves','#0b1e3f','#8fd3ff','#c5e6ff','#8fd3ff','#2a4a80','#c5e6ff','serif','bold'],
  ['dune','Dune','Nature','waves','#efe3cf','#3c2f1e','#6e5b40','#c9864a','#d9c3a0','#3c2f1e','serif','bold'],
  ['bloom','Bloom','Nature','flower','#d4552d','#fff6ec','#ffd9c4','#f5b930','#f5e6d3','#fff6ec','serif','bold'],
  ['daisy','Daisy','Nature','flower','#2f5d50','#fff8e7','#cfe5dc','#ffd23f','#e9f1ea','#ffffff','serif','bold'],
  ['sakura','Sakura','Nature','flower','#fbe3ea','#6a1b3a','#94506b','#ff7aa8','#ffffff','#ffd1df','serif','bold'],
  ['marigold','Marigold','Nature','flower','#ffb238','#3a1d00','#6b3d0a','#e8541f','#fff1d6','#fff6e5','serif','bold'],
  ['saffron','Saffron','Nature','sun','#f2a93b','#2a1606','#5b3510','#fff4dc','#f2a93b','#c96a12','serif','bold'],
  ['solstice','Solstice','Nature','sun','#1b1b3a','#ffd36e','#c9c3e6','#ffd36e','#1b1b3a','#ff9f43','serif','bold'],
  ['desert','Desert sun','Nature','sun','#e9c9a0','#4a2a12','#7a5232','#d9542b','#e9c9a0','#f6e3c6','serif','bold'],
  ['topo','Topo olive','Nature','topo','#5b6b3a','#f4efe1','#d8dcc4','#e8d27a','#f4efe1','#46542b','inter','classic'],
  ['clay','Topo clay','Nature','topo','#c98a5e','#2b170a','#5a3720','#2b170a','#2b170a','#a86c43','inter','classic'],
  ['stone','Topo stone','Nature','topo','#e5e1d8','#2c2a26','#6a665e','#d9542b','#2c2a26','#cfc9bc','inter','classic'],
  ['starry','Starry night','Nature','stars','#0d1440','#ffe9a8','#c3c9f0','#ffe9a8','#6f7bd9','#ffffff','serif','classic'],
  ['dreamy','Dreamy','Nature','stars','#2a1b4d','#f7d6ff','#cdbbe6','#ffb3e6','#8f7bd9','#ffffff','serif','classic'],
  ['cosmos','Cosmos','Nature','stars','#000000','#ffffff','#a9b4c2','#8fd3ff','#3d4a5c','#ffffff','inter','classic'],
  // Bold
  ['byellow','Brutal yellow','Bold','brutal','#ffe600','#000000','#222222','#000000','#ff5b1f','#ffffff','sans','brutal'],
  ['bblue','Brutal blue','Bold','brutal','#4d7cff','#000000','#0e1a40','#000000','#ffe600','#ffffff','sans','brutal'],
  ['bpink','Brutal pink','Bold','brutal','#ff90e8','#000000','#2a0a26','#000000','#23f0c7','#ffffff','sans','brutal'],
  ['typemono','Type mono','Bold','letter','#111111','#ffffff','#9a9a9a','#ff5b1f','#ffffff','#ffffff','sans','bold'],
  ['typered','Type red','Bold','letter','#e63b2e','#ffffff','#ffd5d0','#111111','#ffffff','#ffffff','sans','bold'],
  ['typecream','Type cream','Bold','letter','#f1eadb','#1a1a1a','#5c5649','#1a1a1a','#1a1a1a','#1a1a1a','serif','bold'],
  ['bauhaus','Bauhaus','Bold','bauhaus','#f4efe4','#111111','#4d4a44','#e63b2e','#1f4fd8','#f5b930','sans','bold'],
  ['bauhausn','Bauhaus night','Bold','bauhaus','#16161a','#f4efe4','#a9a59c','#e63b2e','#3d6bff','#f5b930','sans','bold'],
  // Minimal
  ['arc','Arc','Minimal','arcs','#f1eee6','#111111','#5a5750','#111111','#111111','#ff5b1f','sans','bold'],
  ['rainbow','Rainbow arch','Minimal','arcs','#fff1db','#3a2212','#6b4a30','#e8541f','#f5a623','#7a9e7e','serif','bold'],
  ['tarch','Terracotta arch','Minimal','arcs','#c8664a','#fff4ea','#ffd9c7','#fff4ea','#f2b38f','#7a2e1a','serif','bold'],
  ['dusk','Dusk arch','Minimal','arcs','#2a2140','#ffd7a8','#cbbfe0','#ffd7a8','#ff8a65','#8f7bd9','serif','bold'],
  ['field','Field','Minimal','dots','#2f4fd8','#ffffff','#d3dcff','#ffffff','#ffffff','#ffffff','sans','bold'],
  ['halftone','Halftone','Minimal','dots','#ff5a3c','#ffffff','#ffe0d9','#ffffff','#ffffff','#ffffff','sans','bold'],
  ['monodots','Mono dots','Minimal','dots','#f5f5f0','#111111','#5a5a55','#111111','#111111','#111111','inter','bold'],
  ['terrazzo','Terrazzo','Minimal','terrazzo','#f3ece2','#2a2622','#6b645b','#e8541f','#3a6ff7','#2fb36d','serif','classic'],
  ['tnight','Terrazzo night','Minimal','terrazzo','#1f1f24','#f3ece2','#a9a49b','#ff8a65','#8fd3ff','#c9f24d','serif','classic'],
];
export const FUN: Record<string, Fun> = Object.fromEntries(D.map(([id, label, cat, motif, bg, ink, sub, accent, a2, a3, font, layout, foil]) => [id, {id, label, cat, motif, bg, ink, sub, accent, a2, a3, font, layout, foil}]));
export const COLLECTIONS = ['Playful', 'Holo & Glass', 'Luxe', 'Retro', 'Nature', 'Bold', 'Minimal'];
// Older design names, kept so cards made earlier still show well
const LEGACY: Record<string, string> = {holo: 'aurora', navy: 'ndeco', emerald: 'edeco', onyx: 'noir', pearl: 'arc', sapphire: 'oglass', rose: 'rosegold', sunset: 'rglass', burgundy: 'bdeco', ocean: 'lagoon', atelier: 'noir'};
export const funOf = (p: Partial<Card>): Fun => {
  if(isCustom(p)) return {...FUN.glass, id: 'custom', label: 'Your colours', bg: p.c1!, a2: p.c2!, accent: p.c2!, a3: mix(p.c1!, '#ffffff', .4), ink: lum(mix(p.c1!, p.c2!, .5)) > .45 ? '#141414' : '#ffffff', sub: lum(mix(p.c1!, p.c2!, .5)) > .45 ? '#333333' : '#f1f1f1'};
  const t = p.t && (FUN[p.t] ? p.t : LEGACY[p.t]);
  return (t && FUN[t]) || FUN.sunny;
};
// A stable playful design for a lead's card, picked from its id
export const leadStyle = (c: {id: string; style?: string}) => { if(c.style && (FUN[c.style] || THEMES.some(t => t[0] === c.style))) return c.style; const k = Object.keys(FUN).filter(x => FUN[x].layout !== 'classic'); let h = 0; for(const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return k[h % k.length]; };
export const leadCard = (c: Contact): Partial<Card> => ({name: c.name, title: c.title, org: c.org, tel: c.tel, email: c.email, url: c.url, t: leadStyle(c)});

const HEX = /^#[0-9a-f]{6}$/i;
export const isCustom = (p: Partial<Card>) => p.t === 'custom' && HEX.test(p.c1 || '') && HEX.test(p.c2 || '');
const lum = (h: string) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export const mix = (a: string, b: string, t: number) => '#' + [0, 1, 2].map(i => { const x = parseInt(a.slice(1 + 2 * i, 3 + 2 * i), 16), y = parseInt(b.slice(1 + 2 * i, 3 + 2 * i), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); }).join('');
export function themeOf(p: Card): Theme { const f = funOf(p); return [f.id, f.label, f.bg, f.a2, f.ink, f.sub, f.accent]; }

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
// Card links carry the card itself (no server). Version 2 is compact: the values in a fixed order,
// separated by an invisible character, so links and QR codes stay short. Old JSON links still open.
const SEP = '\u001f';
const V2 = ['name','title','org','tel','email','t','wa','url','li','adr','ig','x','bio','na','ta','oa','c1','c2'] as const;
export function pack(p: Partial<Card>){
  const vals = V2.map(f => String((p as any)[f] || '').split(SEP).join(' ').trim());
  while(vals.length && !vals[vals.length - 1]) vals.pop();
  return b64e(vals.join(SEP));
}
export function unpack(code: string): Partial<Card> | null {
  try{ const raw = b64d(code); const o: any = raw.charAt(0) === '{' ? JSON.parse(raw) : Object.fromEntries(raw.split(SEP).map((v, i) => [V2[i], v]).filter(([k, v]) => k && v)); const p: any = {}; for(const f of F) if(typeof o[f] === 'string') p[f] = o[f].slice(0, f === 'bio' ? 200 : 120); return (p.name || p.email || p.tel) ? p : null; }catch(e){ return null; }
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
