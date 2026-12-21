// Tappio — serverless digital visiting card. All data lives on the phone and inside the card link.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'tapcard';

// Fields carried in a card link (short keys keep the QR small)
const F = ['name','title','org','tel','wa','email','url','adr','li','ig','x','bio','t','na','ta','oa','c1','c2'];
const FORM = ['label','name','title','org','tel','wa','email','url','adr','li','ig','x','bio','na','ta','oa'];

// [id, label, gradient start, gradient end, text, subtext, brand colour]
const THEMES = [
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
const HEX = /^#[0-9a-f]{6}$/i;
const isCustom = p => p.t === 'custom' && HEX.test(p.c1 || '') && HEX.test(p.c2 || '');
const theme = p => isCustom(p) ? 'custom' : THEMES.some(t => t[0] === p.t) ? p.t : 'titanium';
const lum = h => { const n = parseInt(h.slice(1),16), c = [n>>16, n>>8&255, n&255].map(v => { v /= 255; return v <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4; }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
const mix = (a, b, t) => '#' + [0,1,2].map(i => { const x = parseInt(a.slice(1+2*i,3+2*i),16), y = parseInt(b.slice(1+2*i,3+2*i),16); return Math.round(x + (y-x)*t).toString(16).padStart(2,'0'); }).join('');
function customTheme(p){
  const c1 = p.c1, c2 = p.c2, light = lum(mix(c1, c2, .5)) > .42;
  return ['custom','Custom',c1,c2, light ? '#141816' : '#ffffff', light ? mix(c1,'#000000',.55) : mix(c1,'#ffffff',.72), light ? mix(c1,'#000000',.35) : c1];
}
const themeOf = p => isCustom(p) ? customTheme(p) : THEMES.find(t => t[0] === theme(p));
function applyTheme(el, p){
  const props = ['--bgc','--ink','--sub','--txt','--ln','--mb','--mi','--glow','--sheen'];
  if(!isCustom(p)){ props.forEach(k => el.style.removeProperty(k)); return; }
  const [, , c1, c2, ink, sub] = customTheme(p), light = ink !== '#ffffff';
  el.style.setProperty('--bgc', 'radial-gradient(110% 90% at 100% 0%,'+c1+'66 0%,transparent 60%),linear-gradient(150deg,'+c1+','+c2+')');
  el.style.setProperty('--ink', ink); el.style.setProperty('--sub', sub); el.style.setProperty('--txt', light ? '#2a302d' : '#f1f4f9');
  el.style.setProperty('--ln', light ? '#00000020' : '#ffffff26'); el.style.setProperty('--sheen', light ? '#ffffff66' : '#ffffff14');
  el.style.setProperty('--mb', light ? ink : '#ffffff'); el.style.setProperty('--mi', light ? '#ffffff' : c2); el.style.setProperty('--glow', c2 + 'cc');
}

const DEFAULT_TPL = [
  {id:'t1', name:'Nice to meet you', text:'Hi {first}, it was great meeting you{at_event}. Here is my digital card so you have my details:\n{mycard}\n\nBest regards,\n{myname}'},
  {id:'t2', name:'Set up a call', text:'Hi {first}, thanks again for the chat{at_event}. Would you have 20 minutes next week for a quick call to continue our discussion?\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t3', name:'Send details', text:'Hi {first}, as promised, here are more details on what we discussed{at_event}. Happy to answer any questions.\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t4', name:'عربي', text:'مرحباً {first}، سعدت بلقائك{at_event_ar}. هذه بطاقتي الرقمية:\n{mycard}\n\nمع أطيب التحيات،\n{myname}'},
];
let S = {cards:[], active:0, contacts:[], pending:null, viewing:null, filter:'', event:{name:'', on:false}, templates:DEFAULT_TPL, vlang:'en', rf:'', sf:'', hook:{url:'', auto:false}, pendingVoice:null, pendingRate:''};
const STAGES = ['New','Contacted','Meeting','Proposal','Won','Lost'];
const RATE = {hot:['Hot','#d9480f'], warm:['Warm','#f59f00'], cold:['Cold','#4c6ef5']};
const card = () => S.cards[S.active];

// ---------- storage ----------
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
function load(){
  try{
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if(d){
      if(d.cards) { S.cards = d.cards; S.active = d.active || 0; }
      else if(d.profile) S.cards = [{id:uid(), label:'Work', ...d.profile}];   // older versions
      S.contacts = d.contacts || [];
      if(d.event) S.event = d.event;
      if(Array.isArray(d.templates) && d.templates.length) S.templates = d.templates;
      if(d.hook) S.hook = d.hook;
    }
  }catch(e){}
  if(!S.cards.length) S.cards = [{id:uid(), label:'Work'}];
  if(S.active >= S.cards.length) S.active = 0;
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify({cards:S.cards, active:S.active, contacts:S.contacts, event:S.event, templates:S.templates, hook:S.hook})); }catch(e){} }

// ---------- card link ----------
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function pack(p){ const o = {}; for(const f of F) if(p[f] && String(p[f]).trim()) o[f] = String(p[f]).trim(); return b64e(JSON.stringify(o)); }
function unpack(code){ try{ const o = JSON.parse(b64d(code)); const p = {}; for(const f of F) if(typeof o[f] === 'string') p[f] = o[f].slice(0, f === 'bio' ? 200 : 120); return (p.name || p.email || p.tel) ? p : null; }catch(e){ return null; } }
const base = () => location.origin + location.pathname;
const cardLink = p => base() + '#c=' + pack(p);
function fromUrl(text){ const m = String(text).match(/#c=([A-Za-z0-9_-]+)/); return m ? unpack(m[1]) : null; }

// ---------- link helpers ----------
const digits = s => String(s || '').replace(/[^\d]/g,'');
const handle = s => String(s || '').trim().replace(/^@/,'').replace(/^https?:\/\/(www\.)?[^/]+\//,'').replace(/\/$/,'');
const http = s => /^https?:\/\//i.test(s) ? s : 'https://' + s;
const waNum = p => digits(p.wa || p.tel);
const href = {
  tel: v => 'tel:' + v.replace(/[^\d+]/g,''),
  wa: v => 'https://wa.me/' + digits(v),
  email: v => 'mailto:' + v,
  url: v => http(v),
  adr: v => 'https://maps.google.com/?q=' + encodeURIComponent(v),
  li: v => http(/linkedin\.com/i.test(v) ? v.replace(/^https?:\/\//,'') : 'linkedin.com/in/' + handle(v)),
  ig: v => 'https://instagram.com/' + handle(v),
  x: v => 'https://x.com/' + handle(v),
};

// ---------- vCard ----------
const ve = s => String(s || '').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
function vcard(p){
  const parts = (p.name || '').trim().split(/\s+/), last = parts.length > 1 ? parts.pop() : '', first = parts.join(' ');
  const L = ['BEGIN:VCARD','VERSION:3.0','N:'+ve(last)+';'+ve(first)+';;;','FN:'+ve(p.name || p.email || p.tel)];
  if(p.org) L.push('ORG:'+ve(p.org));
  if(p.title) L.push('TITLE:'+ve(p.title));
  if(p.tel) L.push('TEL;TYPE=CELL:'+ve(p.tel));
  if(p.wa && digits(p.wa) !== digits(p.tel)) L.push('TEL;TYPE=WHATSAPP:'+ve(p.wa));
  if(p.email) L.push('EMAIL;TYPE=WORK:'+ve(p.email));
  if(p.url) L.push('URL:'+ve(http(p.url)));
  if(p.li) L.push('URL;TYPE=LinkedIn:'+ve(href.li(p.li)));
  if(p.ig) L.push('URL;TYPE=Instagram:'+ve(href.ig(p.ig)));
  if(p.x) L.push('URL;TYPE=X:'+ve(href.x(p.x)));
  if(p.adr) L.push('ADR;TYPE=WORK:;;'+ve(p.adr)+';;;;');
  const note = [[p.na, p.ta, p.oa].filter(Boolean).join(' — '), p.bio, p.event && ('Met at '+p.event), p.note].filter(Boolean).join('\n');
  if(note) L.push('NOTE:'+ve(note));
  L.push('END:VCARD'); return L.join('\r\n');
}
const un = s => s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
function parseV(t){
  if(!/BEGIN:VCARD/i.test(t)) return null;
  const p = {};
  for(const l of t.replace(/\r\n[ \t]/g,'').split(/\r?\n/)){
    const i = l.indexOf(':'); if(i < 0) continue;
    const k = l.slice(0,i).toUpperCase(), b = k.split(';')[0], v = un(l.slice(i+1));
    if(b==='FN') p.name = v; else if(b==='ORG') p.org = v.split(';')[0]; else if(b==='TITLE') p.title = v;
    else if(b==='TEL' && !p.tel) p.tel = v; else if(b==='EMAIL' && !p.email) p.email = v;
    else if(b==='URL'){ if(/LINKEDIN/.test(k) || /linkedin\.com/i.test(v)) p.li = v; else if(!p.url) p.url = v; }
  }
  return (p.name || p.email || p.tel) ? p : null;
}

// ---------- files ----------
function download(name, data, type){
  const blob = data instanceof Blob ? data : new Blob([data], {type}), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const safeName = s => (s || 'contact').replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'_') || 'contact';
const saveVcf = p => download(safeName(p.name)+'.vcf', vcard(p), 'text/vcard');

// ---------- rendering ----------
function qrSvg(text){
  if(!window.qrcode) return '';
  const q = qrcode(0,'M'); q.addData(unescape(encodeURIComponent(text))); q.make();
  return q.createSvgTag({cellSize:4, margin:0, scalable:true});
}
function linkify(x, kind){
  const k = kind || (/^\+?[\d\s()-]{6,}$/.test(x) ? 'tel' : /@/.test(x) ? 'email' : 'url');
  const ext = k === 'url' || k === 'li' || k === 'ig' || k === 'x' || k === 'adr' || k === 'wa';
  return '<a href="'+esc(href[k](x))+'"'+(ext ? ' target="_blank" rel="noopener"' : '')+'>'+esc(x)+'</a>';
}
const initials = n => (n || '').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w => w[0].toUpperCase()).join('') || 'TC';
const hasAr = p => !!(p.na || p.ta || p.oa);
function cardHtml(p, lang){
  const ar = lang === 'ar' && hasAr(p);
  const name = ar ? (p.na || p.name) : p.name, title = ar ? (p.ta || p.title) : p.title, org = ar ? (p.oa || p.org) : p.org;
  const rows = [['tel',p.tel],['email',p.email],['url',p.url]].filter(r => r[1]).map(([k,v]) => '<li>'+linkify(v,k)+'</li>').join('');
  const badge = p.logo && /^data:image\//.test(p.logo) ? '<img class="mono" alt="" src="'+esc(p.logo)+'">' : '<span class="mono">'+esc(initials(p.name))+'</span>';
  return '<div class="hd">'+badge+(org ? '<span class="chip">'+esc(org)+'</span>' : '')+'</div>' +
    '<div><h2>'+esc(name || (ar ? 'الاسم' : 'Your name'))+'</h2>' + (!ar && p.na ? '<div class="ar">'+esc(p.na)+'</div>' : '') +
    '<div class="role">'+esc(title || (org ? '' : 'Job title · Company'))+'</div><ul>'+rows+'</ul></div>';
}
function paint(el, p, lang){ el.dataset.t = theme(p); applyTheme(el, p); el.dir = lang === 'ar' && hasAr(p) ? 'rtl' : 'ltr'; el.innerHTML = cardHtml(p, lang); }
const ICON = {
  tel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  email:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  url:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  adr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.2z"/><path d="M9 9.5c.3 2 1.8 3.8 3.9 4.6l1.1-1.1 2 1-.4 1.6c-3.6.2-7.5-3.6-7.4-7.3L9.8 8l1 2z"/></svg>',
};
const LINKROWS = [['wa','WhatsApp','#25a35a'],['tel','Call','#0a2a5e'],['email','Email','#3b5bdb'],['li','LinkedIn','#0a66c2'],['ig','Instagram','#c13584'],['x','X','#111'],['url','Website','#495057'],['adr','Location','#c2410c']];
function linksHtml(p){
  return LINKROWS.map(([k,label,col]) => {
    const v = k === 'wa' ? (p.wa || '') : p[k]; if(!v) return '';
    const ic = ICON[k] || (k === 'li' ? 'in' : k === 'ig' ? 'IG' : 'X');
    const shown = k === 'ig' || k === 'x' ? '@'+handle(v) : k === 'li' ? 'LinkedIn profile' : v;
    return '<a href="'+esc(href[k](v))+'" target="_blank" rel="noopener"><span class="ic" style="background:'+col+'">'+ic+'</span>'+esc(shown)+'<span class="lb">'+label+'</span></a>';
  }).join('');
}
const hasProfile = (p = card()) => !!(p.name || p.email || p.tel);
function msg(id, t, bad){ const m = $(id); m.textContent = t; m.classList.toggle('bad', !!bad); }
const pop = el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };

function renderCards(){
  $('cards').innerHTML = S.cards.map((c,i) => '<button type="button" data-i="'+i+'" aria-pressed="'+(i===S.active)+'">'+esc(c.label || ('Card '+(i+1)))+'</button>').join('') +
    '<button type="button" class="add" data-add="1">+ New card</button>';
  $('delcard').hidden = S.cards.length < 2;
}
function fillForm(){ for(const f of FORM) $('p-'+f).value = card()[f] || ''; }
function renderThemes(){
  const cur = theme(card());
  $('themes').innerHTML = THEMES.map(([id,label]) => '<button type="button" class="sw" data-theme="'+id+'" aria-pressed="'+(id===cur)+'"><span class="card" data-t="'+id+'"></span>'+label+'</button>').join('') +
    '<button type="button" class="sw" data-theme="custom" aria-pressed="'+(cur==='custom')+'"><span class="card" data-t="custom" id="swc"></span>Your colours</button>';
  const p = card(), cp = {t:'custom', c1: HEX.test(p.c1||'') ? p.c1 : '#13397a', c2: HEX.test(p.c2||'') ? p.c2 : '#050f24'};
  applyTheme($('swc'), cp); $('swc').style.background = 'var(--bgc)';
  $('brandp').hidden = cur !== 'custom'; $('b-c1').value = cp.c1; $('b-c2').value = cp.c2;
  $('logoprev').style.backgroundImage = p.logo ? 'url("'+p.logo+'")' : ''; $('logodel').hidden = !p.logo;
}
function renderCard(){
  const p = card(), t = theme(p);
  const hr = new Date().getHours(), first = (S.cards.find(hasProfile)?.name || '').trim().split(/\s+/)[0];
  $('greet').innerHTML = first ? 'Good ' + (hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening') + ',<br><span>' + esc(first) + '.</span>' : 'Your card,<br><span>one tap away.</span>';
  $('back').dataset.t = t; applyTheme($('back'), p);
  paint($('preview'), p);
  if(hasProfile()) $('qrbox').innerHTML = qrSvg(cardLink(p));
  else { $('flip').classList.remove('on'); $('fliplabel').textContent = 'Show my QR'; }
}
function renderMine(){ renderCards(); fillForm(); renderThemes(); renderCard(); }

const stageOf = c => STAGES.includes(c.stage) ? c.stage : 'New';
function contactMatches(c, q){ return (!q || [c.name,c.org,c.title,c.event,c.note,c.email].join(' ').toLowerCase().includes(q)) && (!S.filter || c.event === S.filter) && (!S.rf || c.rating === S.rf) && (!S.sf || stageOf(c) === S.sf); }
const fmtDate = ts => new Date(ts).toLocaleDateString(undefined, {day:'numeric', month:'short'});
function renderList(){
  const q = $('q').value.trim().toLowerCase();
  const events = [...new Set(S.contacts.map(c => c.event).filter(Boolean))];
  if(S.filter && !events.includes(S.filter)) S.filter = '';
  $('filters').innerHTML = events.length ? ['<button type="button" data-f="" aria-pressed="'+(!S.filter)+'">All</button>'].concat(events.map(e => '<button type="button" data-f="'+esc(e)+'" aria-pressed="'+(S.filter===e)+'">'+esc(e)+'</button>')).join('') : '';
  $('events').innerHTML = events.map(e => '<option value="'+esc(e)+'">').join('');
  renderStats(events);
  const rows = S.contacts.filter(c => contactMatches(c, q));
  $('count').textContent = S.contacts.length ? (S.contacts.length > 99 ? '99+' : S.contacts.length) : '';
  $('list').innerHTML = rows.length ? rows.map(c =>
    '<div class="item"><div class="who"><span class="mono">'+esc(initials(c.name))+'</span><div><h3>'+esc(c.name || c.email || c.tel)+'</h3><div class="r">'+esc([c.title,c.org].filter(Boolean).join(' · '))+'</div></div></div>' +
    (c.event ? '<span class="tag">'+esc(c.event)+'</span>' : '') +
    '<div class="lead"><div class="rate" data-id="'+esc(c.id)+'">'+Object.entries(RATE).map(([k,[l]]) => '<button type="button" data-r="'+k+'" aria-pressed="'+(c.rating===k)+'">'+l+'</button>').join('')+'</div>' +
    '<select data-stage="'+esc(c.id)+'" aria-label="Stage">'+STAGES.map(st => '<option'+(stageOf(c)===st ? ' selected' : '')+'>'+st+'</option>').join('')+'</select>' +
    (c.voice ? '<button type="button" class="sec play" data-a="play" data-id="'+esc(c.id)+'">▶ Voice note</button>' : '') + ((c.meetings || []).length ? '<button type="button" class="sec notesbtn" data-a="notes" data-id="'+esc(c.id)+'">Meeting notes ('+c.meetings.length+')</button>' : '') + '</div>' +
    '<div class="c">'+[['tel',c.tel],['email',c.email]].filter(r => r[1]).map(([k,v]) => linkify(v,k)).join('<br>')+'</div>' +
    (c.note ? '<div class="n">'+esc(c.note)+'</div>' : '') +
    (c.followedAt ? '<div class="done">✓ Followed up '+esc(fmtDate(c.followedAt))+'</div>' : c.remindAt ? '<div class="rem">Follow up '+esc(fmtDate(c.remindAt))+'</div>' : '') +
    '<div class="r">Saved '+esc(fmtDate(c.at))+'</div>' +
    '<div class="acts"><button class="pri" data-a="fu" data-id="'+esc(c.id)+'">Follow up</button><button class="sec" data-a="meet" data-id="'+esc(c.id)+'">Meeting</button><button class="sec" data-a="rem" data-id="'+esc(c.id)+'">Remind me</button><button class="sec" data-a="edit" data-id="'+esc(c.id)+'">More</button></div></div>'
  ).join('') : '<div class="empty">'+(S.contacts.length ? 'No contacts match.' : 'No contacts yet. Tap the Scan button to add someone.')+'</div>';
}

function show(v){
  stopCam();
  const viewing = v === 'view';
  $('nav').hidden = viewing; $('menu').hidden = viewing; document.body.classList.toggle('viewing', viewing);
  $('tagline').textContent = viewing ? 'Digital visiting card' : ({card:'Share your card by QR or link', edit:'Edit your card', list:'Your leads', scan:'Scan a card', tools:'Share tools', settings:'Settings'}[v] || '');
  for(const b of document.querySelectorAll('#nav [data-v], #side [data-v]')) b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false');
  $('fab').setAttribute('aria-selected', v === 'scan');
  for(const s of ['view','card','scan','list','edit','tools','settings']) $('v-'+s).hidden = s !== v;
  closeSide();
  window.scrollTo({top:0, behavior:'instant'});
  if(v === 'list') renderList();
  if(v === 'scan') renderEvbar();
}
function route(){
  const p = fromUrl(location.hash);
  if(p){
    S.viewing = p;
    S.vlang = 'en'; paint($('vcard'), p, 'en');
    $('vlangs').hidden = !hasAr(p); $('vlangs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === 'en'));
    $('vbio').hidden = !p.bio; $('vbio').textContent = p.bio || '';
    $('vlinks').innerHTML = linksHtml(p);
    const first = (p.name || '').split(' ')[0];
    $('bf-title').textContent = first ? 'Share your details with '+first : 'Share your details back';
    $('b-wa').hidden = !waNum(p); $('b-mail').hidden = !p.email;
    $('bf').hidden = !waNum(p) && !p.email;
    const me = S.cards.find(hasProfile);   // pre-fill from the visitor's own card, if they have one
    if(me){ $('b-name').value ||= me.name || ''; $('b-org').value ||= me.org || ''; $('b-tel').value ||= me.tel || ''; $('b-email').value ||= me.email || ''; }
    msg('viewmsg',''); msg('bfmsg',''); show('view');
  } else { show('card'); showLock(); }
}

// ---------- scanning (QR) ----------
let stream = null, raf = 0;
function openFound(p, editable){
  navigator.vibrate?.([30,40,30]);
  S.pending = p;
  for(const f of ['name','title','org','tel','email','url']) $('f-'+f).value = p[f] || '';
  $('fedit').open = !!editable;
  if(S.event.on && S.event.name) $('s-event').value = S.event.name;
  refreshFound(); pop($('fcard')); $('found').hidden = false; window.fx?.buzz([10,40,10]);
}
function refreshFound(){ const p = S.pending; if(!p) return; for(const f of ['name','title','org','tel','email','url']) p[f] = $('f-'+f).value.trim(); paint($('fcard'), p); }
function handleCode(text){
  const p = fromUrl(text) || parseV(text);
  if(!p){ msg('scanmsg','That QR code isn\'t a contact card.', true); return false; }
  openFound(p, false); msg('scanmsg','Card found. Add where you met, then save.');
  return true;
}
function drawTo(src, w, h, max){
  const cv = $('cv'), sc = Math.min(1, max / Math.max(w, h));
  cv.width = Math.round(w*sc); cv.height = Math.round(h*sc);
  const x = cv.getContext('2d', {willReadFrequently:true}); x.drawImage(src, 0, 0, cv.width, cv.height);
  return x;
}
function decode(src, w, h){
  const x = drawTo(src, w, h, 1000), d = x.getImageData(0, 0, x.canvas.width, x.canvas.height);
  return window.jsQR ? jsQR(d.data, d.width, d.height) : null;
}
async function startCam(){
  if(!navigator.mediaDevices?.getUserMedia){ msg('scanmsg','Camera not available here. Use a photo instead.', true); return; }
  try{
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}, audio:false});
    const v = $('vid'); v.srcObject = stream; v.hidden = false; await v.play();
    $('cam').textContent = 'Stop camera'; msg('scanmsg','Looking for a QR code…');
    const tick = () => {
      if(!stream) return;
      if(v.readyState >= 2){ const r = decode(v, v.videoWidth, v.videoHeight); if(r && handleCode(r.data)){ stopCam(); return; } }
      raf = requestAnimationFrame(tick);
    };
    tick();
  }catch(e){ msg('scanmsg','Camera permission was denied. Use a photo instead.', true); }
}
function stopCam(){
  cancelAnimationFrame(raf);
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  const v = $('vid'); if(v){ v.hidden = true; v.srcObject = null; }
  const c = $('cam'); if(c) c.textContent = 'Start camera';
}
const loadImg = file => new Promise((ok, no) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { URL.revokeObjectURL(u); ok(img); }; img.onerror = no; img.src = u; });

// ---------- paper card OCR (runs on the phone) ----------
let ocrWorker = null;
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
async function ocr(img){
  const bar = $('ocrprog'), fill = bar.firstElementChild; bar.hidden = false; fill.style.width = '5%';
  try{
    if(!window.Tesseract){ msg('scanmsg','Loading the card reader (first time only)…'); await loadScript('ocr/tesseract.min.js'); }
    if(!ocrWorker){
      ocrWorker = await Tesseract.createWorker('eng', 1, {
        workerPath: base() + 'ocr/worker.min.js', corePath: base() + 'ocr/', langPath: base() + 'ocr/', gzip: true,
        logger: m => { if(m.status === 'recognizing text') fill.style.width = (20 + m.progress * 80) + '%'; else fill.style.width = '15%'; }
      });
    }
    msg('scanmsg','Reading the card…');
    const x = drawTo(img, img.width, img.height, 1800);
    const { data } = await ocrWorker.recognize(x.canvas);
    fill.style.width = '100%';
    return data.text || '';
  } finally { setTimeout(() => { bar.hidden = true; fill.style.width = '0'; }, 600); }
}
const TITLE_RX = /\b(manager|director|engineer|officer|head|lead|specialist|executive|ceo|cto|cfo|coo|founder|co-founder|consultant|analyst|coordinator|associate|president|partner|designer|developer|assistant|supervisor|architect|administrator|representative|advisor|chairman|owner|sales|marketing|accountant|agent)\b/i;
const ORG_RX = /\b(llc|l\.l\.c|fz-?llc|fze|fzco|ltd|limited|inc|corp|group|company|co\.|trading|solutions|technologies|technology|services|holding|holdings|enterprises|industries|international|consulting|bank|properties|establishment|est\.|centre|center|events)\b/i;
function parseCardText(text){
  const lines = text.split(/\n+/).map(l => l.replace(/[|•·]+/g,' ').replace(/\s+/g,' ').trim()).filter(l => l.length > 1);
  const all = lines.join('\n'), p = {};
  const em = all.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i); if(em) p.email = em[0];
  const ph = all.match(/(?:\+|00)?\d[\d\s().-]{7,}\d/g);
  if(ph){ const best = ph.map(s => s.trim()).sort((a,b) => (/^\+|^00/.test(b) - /^\+|^00/.test(a)) || digits(b).length - digits(a).length)[0]; p.tel = best.replace(/^00/,'+'); }
  const web = all.match(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|ae|net|org|io|co|me|biz|info|sa|uk|in)(?:\/[^\s]*)?/gi);
  if(web){ const w = web.find(u => !p.email || !p.email.toLowerCase().includes(u.toLowerCase().replace(/^https?:\/\/(www\.)?/,''))); if(w) p.url = w; }
  const plain = lines.filter(l => !/@|\d{3}|www\.|https?:|\.com\b|\.ae\b/i.test(l));
  p.title = (plain.find(l => TITLE_RX.test(l) && l.split(' ').length <= 7) || '');
  p.org = (plain.find(l => ORG_RX.test(l) && l !== p.title) || '');
  p.name = plain.find(l => l !== p.title && l !== p.org && /^[A-Za-z][A-Za-z.'-]*(\s+[A-Za-z][A-Za-z.'-]*){1,3}$/.test(l) && !TITLE_RX.test(l) && !ORG_RX.test(l)) || '';
  if(p.name && p.name === p.name.toUpperCase()) p.name = p.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  if(!p.org && p.email){ const dom = p.email.split('@')[1].split('.')[0]; if(!/gmail|hotmail|yahoo|outlook|icloud|live/i.test(dom)) p.org = dom.charAt(0).toUpperCase() + dom.slice(1); }
  return p;
}

// ---------- reminders (.ics) ----------
const icsDate = d => d.getFullYear() + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0');
const icsEsc = s => String(s || '').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
function reminderIcs(c, when){
  const start = new Date(when); start.setHours(9,0,0,0);
  const end = new Date(start.getTime() + 30*60000);
  const stamp = d => icsDate(d) + 'T' + String(d.getHours()).padStart(2,'0') + String(d.getMinutes()).padStart(2,'0') + '00';
  const desc = [c.title && c.org ? c.title+', '+c.org : c.title || c.org, c.tel, c.email, c.event && 'Met at '+c.event, c.note].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tappio//EN','BEGIN:VEVENT','UID:'+uid()+'@tapcard','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),
    'SUMMARY:'+icsEsc('Follow up with '+(c.name || 'contact')),'DESCRIPTION:'+icsEsc(desc),
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc('Follow up with '+(c.name || 'contact')),'TRIGGER:-PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
function setReminder(c, days){
  const d = new Date(); d.setDate(d.getDate() + Number(days)); d.setHours(9,0,0,0);
  c.remindAt = d.getTime(); c.remindSet = Date.now(); save();
  download('Follow_up_'+safeName(c.name)+'.ics', reminderIcs(c, d), 'text/calendar');
}

// ---------- dialog ----------
const dlg = $('dlg');
function openDlg(html){ $('dlgbody').innerHTML = '<button type="button" class="x" data-close aria-label="Close">×</button>' + html; dlg.showModal(); }
dlg.addEventListener('click', e => { if(e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

// ---------- email signature ----------
function signatureHtml(p){
  const [, , c1, , , , brand] = themeOf(p), link = cardLink(p);
  const line2 = [p.title, p.org].filter(Boolean).map(esc).join(' | ');
  const line3 = [p.tel && '<a href="'+esc(href.tel(p.tel))+'" style="color:#555;text-decoration:none">'+esc(p.tel)+'</a>', p.email && '<a href="mailto:'+esc(p.email)+'" style="color:#555;text-decoration:none">'+esc(p.email)+'</a>', p.url && '<a href="'+esc(http(p.url))+'" style="color:#555;text-decoration:none">'+esc(p.url.replace(/^https?:\/\//,''))+'</a>'].filter(Boolean).join(' &nbsp;·&nbsp; ');
  return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#222"><tr>' +
    '<td style="padding-right:14px;border-right:3px solid '+brand+';vertical-align:top"><div style="width:44px;height:44px;border-radius:22px;background:'+c1+';color:#fff;font-weight:bold;font-size:16px;line-height:44px;text-align:center">'+esc(initials(p.name))+'</div></td>' +
    '<td style="padding-left:14px;vertical-align:top"><div style="font-size:16px;font-weight:bold;color:#111">'+esc(p.name)+'</div>' +
    (line2 ? '<div style="color:#555">'+line2+'</div>' : '') + (line3 ? '<div style="color:#555">'+line3+'</div>' : '') +
    '<div style="margin-top:8px"><a href="'+esc(link)+'" style="display:inline-block;background:'+brand+';color:#fff;text-decoration:none;font-weight:bold;font-size:12px;padding:6px 12px;border-radius:14px">View my digital card</a></div></td></tr></table>';
}
function openSignature(){
  const p = card();
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  const html = signatureHtml(p);
  openDlg('<h3>Email signature</h3><p class="hint">Copy it, then paste into Gmail (Settings → Signature) or Outlook (Settings → Mail → Signatures).</p><div class="sigbox" id="sig">'+html+'</div><div class="acts"><button class="pri" id="sigcopy">Copy signature</button></div><div class="msg" id="sigmsg"></div>');
  $('sigcopy').onclick = async () => {
    try{
      await navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([html], {type:'text/html'}), 'text/plain': new Blob([[p.name, [p.title,p.org].filter(Boolean).join(' | '), p.tel, p.email, cardLink(p)].filter(Boolean).join('\n')], {type:'text/plain'})})]);
      msg('sigmsg','Copied. Paste it into your email signature settings.');
    }catch(e){
      const r = document.createRange(); r.selectNodeContents($('sig')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try{ document.execCommand('copy'); msg('sigmsg','Copied. Paste it into your email signature settings.'); }catch(_){ msg('sigmsg','Select the signature above and copy it.', true); }
      sel.removeAllRanges();
    }
  };
}

// ---------- virtual background ----------
function qrCanvasDraw(ctx, text, x, y, size){
  const q = qrcode(0,'M'); q.addData(unescape(encodeURIComponent(text))); q.make();
  const n = q.getModuleCount(), cell = size / n;
  ctx.fillStyle = '#111';
  for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r,c)) ctx.fillRect(Math.floor(x + c*cell), Math.floor(y + r*cell), Math.ceil(cell), Math.ceil(cell));
}
function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
async function drawBackground(p){
  const [, , c1, c2, ink, sub] = themeOf(p), W = 1920, H = 1080;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W*0.85, H*0.1, 0, W*0.85, H*0.1, W*0.6); r.addColorStop(0, '#ffffff22'); r.addColorStop(1, '#ffffff00'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  try{ await document.fonts.load('800 64px Inter'); await document.fonts.load('500 34px Inter'); }catch(e){}
  const font = (w, s) => (w >= 700 ? 800 : w) + ' ' + s + 'px Inter, Arial, sans-serif';
  if(p.logo){ try{ const lg = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = p.logo; }); const h = 90, w = Math.min(260, lg.width * h / lg.height);
    x.fillStyle = '#ffffff'; roundRect(x, W - w - 130, 70, w + 40, h + 40, 18); x.fill(); x.drawImage(lg, W - w - 110, 90, w, h); }catch(e){} }
  x.fillStyle = ink; x.font = font(800, 64); x.fillText(p.name || '', 90, 150);
  x.fillStyle = sub; x.font = font(500, 34); x.fillText([p.title, p.org].filter(Boolean).join('  ·  '), 92, 205);
  // QR panel bottom-right
  const s = 250, px = W - s - 130, py = H - s - 170;
  x.fillStyle = '#ffffff'; roundRect(x, px - 24, py - 24, s + 48, s + 48, 28); x.fill();
  qrCanvasDraw(x, cardLink(p), px, py, s);
  x.fillStyle = ink; x.font = font(700, 30); x.textAlign = 'center'; x.fillText('Scan to save my contact', px + s/2, py + s + 78);
  x.textAlign = 'start';
  return cv;
}
async function openBackground(){
  const p = card();
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  const cv = await drawBackground(p), url = cv.toDataURL('image/png');
  openDlg('<h3>Virtual background</h3><p class="hint">Uses your card design. Your name sits top-left, and the QR code bottom-right so people on the call can scan it. In Teams: Background effects → Add new. In Zoom: Settings → Backgrounds → +.</p><img class="vbg" alt="Virtual background preview" src="'+url+'"><div class="acts"><button class="pri" id="bgdl">Download image</button></div>');
  $('bgdl').onclick = () => cv.toBlob(b => download('Tappio_background_'+safeName(p.name)+'.png', b), 'image/png');
}


// ---------- wallet helper + lock screen ----------
function qrPng(p, size){
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, size, size);
  const m = Math.round(size * 0.08); qrCanvasDraw(x, cardLink(p), m, m, size - 2*m);
  return cv;
}
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const WALLET_STEPS = {
  apple: ['Download your QR image below (it saves to Photos or Files).', 'Install the free <b>Pass2U Wallet</b> app from the App Store.', 'Tap <b>+</b>, choose to read the barcode <b>from a photo</b>, and pick your QR image.', 'Type your name as the card title, choose a colour, then tap <b>Add to Apple Wallet</b>.', 'Open Wallet and show the pass. People scan it to get your Tappio.'],
  google: ['Download your QR image below.', 'Open <b>Google Wallet</b> → <b>Add to Wallet</b> → <b>Everything else</b> → <b>Photo</b>, and pick your QR image. (If that option isn\'t shown in your country, use the free <b>Pass2U Wallet</b> app from Google Play instead.)', 'Name it "My visiting card" and save.', 'Open Wallet and show the pass. People scan it to get your Tappio.'],
};
function openWallet(){
  const p = card();
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  const cv = qrPng(p, 1024), url = cv.toDataURL('image/png');
  const steps = k => '<ol class="steps">' + WALLET_STEPS[k].map(s => '<li>'+s+'</li>').join('') + '</ol>';
  openDlg('<h3>Save to Wallet</h3><p class="hint">Keep your card QR in Apple Wallet or Google Wallet, ready to show at any event.</p>' +
    '<div class="tabs2"><button type="button" data-w="apple" aria-pressed="'+isIOS+'">iPhone</button><button type="button" data-w="google" aria-pressed="'+!isIOS+'">Android</button></div>' +
    '<div id="wsteps">'+steps(isIOS ? 'apple' : 'google')+'</div>' +
    '<img class="vbg tall" alt="Your card QR code" src="'+url+'" style="max-width:200px"><div class="acts"><button class="pri" id="wdl">Download QR image</button></div>');
  $('dlgbody').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { $('dlgbody').querySelectorAll('[data-w]').forEach(o => o.setAttribute('aria-pressed', o === b)); $('wsteps').innerHTML = steps(b.dataset.w); });
  $('wdl').onclick = () => cv.toBlob(b => download('Tappio_QR_'+safeName(p.name)+'.png', b), 'image/png');
}
async function drawLock(p){
  const [, , c1, c2, ink, sub] = themeOf(p), W = 1179, H = 2556;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, W*0.4, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W*0.9, H*0.05, 0, W*0.9, H*0.05, W*1.1); r.addColorStop(0, '#ffffff26'); r.addColorStop(1, '#ffffff00'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  try{ await document.fonts.load('800 76px Inter'); await document.fonts.load('500 44px Inter'); }catch(e){}
  const font = (w, s) => (w >= 700 ? 800 : w) + ' ' + s + 'px Inter, Arial, sans-serif';
  // keep the top ~38% clear for the lock-screen clock
  const s = 640, qx = (W - s)/2, qy = 1080;
  x.fillStyle = '#fff'; roundRect(x, qx - 48, qy - 48, s + 96, s + 96, 56); x.fill();
  qrCanvasDraw(x, cardLink(p), qx, qy, s);
  x.textAlign = 'center';
  x.fillStyle = ink; x.font = font(800, 76); x.fillText(p.name || '', W/2, qy + s + 200);
  x.fillStyle = sub; x.font = font(500, 44); x.fillText([p.title, p.org].filter(Boolean).join(' · '), W/2, qy + s + 270, W - 120);
  x.font = font(600, 38); x.fillText('Scan to save my contact', W/2, qy - 110);
  return cv;
}
async function openLock(){
  const p = card();
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  const cv = await drawLock(p), url = cv.toDataURL('image/png');
  openDlg('<h3>Lock screen QR</h3><p class="hint">Set this as your lock-screen wallpaper. At an event, just wake your phone and let people scan. iPhone: open the image in Photos → Share → <b>Use as Wallpaper</b>. Android: Photos → ⋮ → <b>Use as</b> → Wallpaper.</p><img class="vbg tall" alt="Lock screen wallpaper preview" src="'+url+'"><div class="acts"><button class="pri" id="lkdl">Download wallpaper</button></div>');
  $('lkdl').onclick = () => cv.toBlob(b => download('Tappio_lockscreen_'+safeName(p.name)+'.png', b), 'image/png');
}


// ---------- event mode + stats ----------
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0,0,0,0); return x.getTime(); };
function renderEvbar(){
  const el = $('evbar'), on = S.event.on && S.event.name;
  el.classList.toggle('on', !!on);
  if(on){
    const today = S.contacts.filter(c => c.event === S.event.name && c.at >= dayStart()).length;
    el.innerHTML = '<span class="dot"></span><span>Event mode · <b>'+esc(S.event.name)+'</b> · '+today+' met today</span><span class="sp"></span><button class="sec" type="button" data-ev="edit">Change</button><button class="sec" type="button" data-ev="end">End</button>';
  } else {
    el.innerHTML = '<span>At an event? Turn on <b>event mode</b> and every scan is tagged automatically.</span><span class="sp"></span><button class="pri" type="button" data-ev="edit">Start event mode</button>';
  }
}
function openEventDlg(){
  const past = [...new Set(S.contacts.map(c => c.event).filter(Boolean))];
  openDlg('<h3>Event mode</h3><p class="hint">Every card you scan or keep is tagged with this event, so you can filter and follow up later.</p><form id="evf" style="margin-top:14px"><label>Event name<input id="ev-name" list="events" placeholder="e.g. GITEX Global — Hall 4" required></label>' +
    (past.length ? '<div class="tpls">'+past.slice(0,6).map(e => '<button type="button" data-pe="'+esc(e)+'">'+esc(e)+'</button>').join('')+'</div>' : '') +
    '<div class="acts"><button class="pri" type="submit">Start event mode</button></div></form>');
  $('ev-name').value = S.event.name || '';
  $('dlgbody').querySelectorAll('[data-pe]').forEach(b => b.onclick = () => { $('ev-name').value = b.dataset.pe; });
  $('evf').onsubmit = e => { e.preventDefault(); const n = $('ev-name').value.trim(); if(!n) return; S.event = {name:n, on:true}; save(); dlg.close(); renderEvbar(); if(!$('found').hidden) $('s-event').value = n; };
}
$('evbar').addEventListener('click', e => {
  const b = e.target.closest('[data-ev]'); if(!b) return;
  if(b.dataset.ev === 'end'){ S.event.on = false; save(); renderEvbar(); } else openEventDlg();
});
function renderStats(events){
  const now = Date.now(), t0 = dayStart(), w0 = dayStart(new Date(now - 6*864e5)), eod = t0 + 864e5;
  const due = S.contacts.filter(c => c.remindAt && c.remindAt < eod && !(c.followedAt && c.followedAt >= (c.remindSet || 0))).length;
  const tile = (n, l, cls) => '<div class="stat'+(cls ? ' '+cls : '')+'"><b>'+n+'</b><span>'+l+'</span></div>';
  $('stats').innerHTML = S.contacts.length ? tile(S.contacts.length,'Contacts') + tile(S.contacts.filter(c => c.at >= t0).length,'Met today') + tile(S.contacts.filter(c => c.rating === 'hot').length,'Hot leads') + tile(due,'Follow-ups due', due ? 'due' : '') : '';
  const pc = STAGES.map(st => [st, S.contacts.filter(c => stageOf(c) === st).length]), pm = Math.max(1, ...pc.map(x => x[1]));
  $('pipe').hidden = !S.contacts.length;
  $('pipe').innerHTML = '<h4>Pipeline</h4>' + pc.map(([st,n]) => '<button type="button" data-st="'+st+'"><span>'+st+'</span><span><i style="width:'+Math.max(n ? 6 : 0, n/pm*100).toFixed(0)+'%;'+(st==='Won' ? 'background:#2fb36d' : st==='Lost' ? 'background:#adb5bd' : '')+'"></i></span><em>'+n+'</em></button>').join('');
  const counts = events.map(e => [e, S.contacts.filter(c => c.event === e).length]).sort((a,b) => b[1] - a[1]).slice(0,6);
  const max = Math.max(1, ...counts.map(c => c[1]));
  $('byev').hidden = counts.length < 1;
  $('byev').innerHTML = '<h4>People met by event</h4>' + counts.map(([e,n]) => '<button type="button" data-f="'+esc(e)+'"><span>'+esc(e)+'</span><span><i style="width:'+Math.max(6, n/max*100).toFixed(0)+'%"></i></span><em>'+n+'</em></button>').join('');
}
$('byev').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if(!b) return; S.filter = S.filter === b.dataset.f ? '' : b.dataset.f; renderList(); });

// ---------- follow-up templates ----------
function fillTpl(text, c){
  const me = S.cards.find(hasProfile) || {}, first = (c.name || '').trim().split(/\s+/)[0] || '';
  return text.replace(/\{first\}/g, first).replace(/\{name\}/g, c.name || '').replace(/\{event\}/g, c.event || '')
    .replace(/\{at_event\}/g, c.event ? ' at ' + c.event : '').replace(/\{at_event_ar\}/g, c.event ? ' في ' + c.event : '')
    .replace(/\{myname\}/g, me.name || '').replace(/\{mycard\}/g, hasProfile(me) ? cardLink(me) : '');
}
function openFollowUp(c, pick){
  let cur = S.templates.find(t => t.id === pick) || S.templates[0];
  const canWa = !!digits(c.wa || c.tel), canMail = !!c.email;
  openDlg('<h3>Follow up with '+esc(c.name || 'contact')+'</h3><div class="tpls" id="tpls"></div>' +
    '<label>Message<textarea id="fu-text" rows="8"></textarea></label>' +
    '<div class="acts">' + (canWa ? '<button class="pri" id="fu-wa">Send on WhatsApp</button>' : '') + (canMail ? '<button class="'+(canWa ? 'sec' : 'pri')+'" id="fu-mail">Send by email</button>' : '') + '<button class="sec" id="fu-copy">Copy</button></div>' +
    '<p class="hint" style="margin-top:14px"><button type="button" class="pill" id="fu-edit">Edit templates</button></p><div class="msg" id="fumsg"></div>');
  const draw = () => {
    $('tpls').innerHTML = S.templates.map(t => '<button type="button" data-t="'+esc(t.id)+'" aria-pressed="'+(t === cur)+'">'+esc(t.name)+'</button>').join('');
    const txt = fillTpl(cur.text, c); $('fu-text').value = txt; $('fu-text').dir = /[\u0600-\u06FF]/.test(cur.text) ? 'rtl' : 'ltr';
  };
  draw();
  $('tpls').onclick = e => { const b = e.target.closest('[data-t]'); if(!b) return; cur = S.templates.find(t => t.id === b.dataset.t); draw(); };
  const sent = () => { c.followedAt = Date.now(); save(); renderList(); };
  if(canWa) $('fu-wa').onclick = () => { sent(); location.href = 'https://wa.me/' + digits(c.wa || c.tel) + '?text=' + encodeURIComponent($('fu-text').value); };
  if(canMail) $('fu-mail').onclick = () => { sent(); location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent(cur.name === 'عربي' ? 'سعدت بلقائك' : 'Great meeting you' + (c.event ? ' at ' + c.event : '')) + '&body=' + encodeURIComponent($('fu-text').value); };
  $('fu-copy').onclick = async () => { try{ await navigator.clipboard.writeText($('fu-text').value); sent(); msg('fumsg','Copied. Paste it into any app.'); }catch(e){ msg('fumsg','Select the message and copy it.', true); } };
  $('fu-edit').onclick = () => openTemplates(c);
}
function openTemplates(back){
  const draw = () => '<h3>Message templates</h3><p class="ph">Use <code>{first}</code> first name, <code>{name}</code>, <code>{at_event}</code> " at GITEX", <code>{myname}</code>, <code>{mycard}</code> your card link.</p>' +
    S.templates.map(t => '<div class="tedit" data-id="'+esc(t.id)+'"><input value="'+esc(t.name)+'" data-k="name" aria-label="Template name"><textarea rows="4" data-k="text" aria-label="Template text"'+(/[\u0600-\u06FF]/.test(t.text) ? ' dir="rtl"' : '')+'>'+esc(t.text)+'</textarea><button type="button" class="sec" data-del="1" style="justify-self:start;min-height:36px;font-size:13px">Delete</button></div>').join('') +
    '<div class="acts"><button class="sec" id="tp-add">+ Add template</button><button class="pri" id="tp-save">Save</button><button class="sec" id="tp-reset">Reset to defaults</button></div>';
  openDlg(draw());
  const collect = () => { S.templates = [...$('dlgbody').querySelectorAll('.tedit')].map(d => ({id:d.dataset.id, name:d.querySelector('[data-k=name]').value.trim() || 'Template', text:d.querySelector('[data-k=text]').value})); };
  const bind = () => {
    $('dlgbody').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if(S.templates.length < 2) return; b.closest('.tedit').remove(); });
    $('tp-add').onclick = () => { collect(); S.templates.push({id:uid(), name:'New template', text:'Hi {first}, '}); $('dlgbody').innerHTML = '<button type="button" class="x" data-close aria-label="Close">×</button>' + draw(); bind(); };
    $('tp-save').onclick = () => { collect(); save(); if(back) openFollowUp(back); else dlg.close(); };
    $('tp-reset').onclick = () => { S.templates = DEFAULT_TPL.map(t => ({...t})); save(); $('dlgbody').innerHTML = '<button type="button" class="x" data-close aria-label="Close">×</button>' + draw(); bind(); };
  };
  bind();
}

// ---------- booth mode ----------
let wake = null, boothIdx = 0;
async function keepAwake(){ try{ if('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); }catch(e){} }
function drawBooth(){
  const ready = S.cards.map((c,i) => [c,i]).filter(([c]) => hasProfile(c));
  const [p] = ready[boothIdx % ready.length], [, , c1, c2, , sub] = themeOf(p);
  const b = $('booth');
  b.style.setProperty('--bb', 'linear-gradient(160deg,'+c1+','+c2+')'); b.style.background = 'linear-gradient(160deg,'+c1+','+c2+')';
  b.style.setProperty('--bs', sub); b.style.color = themeOf(p)[4];
  b.innerHTML = '<button type="button" class="x" id="bx" aria-label="Close booth mode">×</button><div class="in">' +
    (p.logo ? '<img alt="" src="'+esc(p.logo)+'" style="max-height:64px;max-width:200px;background:#fff;border-radius:12px;padding:8px">' : '') +
    '<div class="cta">Scan to save my contact</div><div class="q">'+qrSvg(cardLink(p))+'</div>' +
    '<h2>'+esc(p.name)+'</h2>' + (p.na ? '<div class="t" style="font-family:\'IBM Plex Sans Arabic\',sans-serif" dir="rtl">'+esc(p.na)+'</div>' : '') +
    '<div class="t">'+esc([p.title, p.org].filter(Boolean).join(' · '))+'</div>' +
    (S.event.on && S.event.name ? '<span class="ev">'+esc(S.event.name)+'</span>' : '') +
    (ready.length > 1 ? '<div class="nav2"><button type="button" id="bnext">Switch card ('+esc(p.label || '')+')</button></div>' : '') + '</div>';
  $('bx').onclick = closeBooth;
  if(ready.length > 1) $('bnext').onclick = () => { boothIdx++; drawBooth(); };
}
async function openBooth(){
  if(!S.cards.some(hasProfile)){ msg('cardmsg','Add your name first.', true); return; }
  boothIdx = Math.max(0, S.cards.filter(hasProfile).indexOf(card()));
  drawBooth(); $('booth').hidden = false; $('nav').hidden = true;
  try{ await document.documentElement.requestFullscreen?.(); }catch(e){}
  keepAwake();
}
function closeBooth(){
  $('booth').hidden = true; $('nav').hidden = !$('v-view').hidden;
  try{ wake?.release(); }catch(e){} wake = null;
  if(document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if(!$('booth').hidden && document.visibilityState === 'visible') keepAwake(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('booth').hidden) closeBooth(); });

// ---------- backup & restore ----------
function openBackup(){
  openDlg('<h3>Backup &amp; restore</h3><p class="hint">Everything lives on this phone. Save a backup file to iCloud Drive, Google Drive or email it to yourself, then restore it on a new phone.</p>' +
    '<div class="stats" style="margin-top:14px;grid-template-columns:repeat(3,minmax(0,1fr))"><div class="stat"><b>'+S.cards.length+'</b><span>Cards</span></div><div class="stat"><b>'+S.contacts.length+'</b><span>Contacts</span></div><div class="stat"><b>'+S.templates.length+'</b><span>Templates</span></div></div>' +
    '<div class="acts"><button class="pri" id="bk-save">Download backup</button><button class="sec" id="bk-load">Restore from file</button></div><div class="msg" id="bkmsg"></div>');
  $('bk-save').onclick = async () => {
    const d = new Date(), stamp = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    const voice = {};
    for(const c of S.contacts.filter(c => c.voice)){ try{ const b = await vGet(c.id); if(b) voice[c.id] = await blobToData(b); }catch(e){} }
    for(const c of S.contacts) for(const m of (c.meetings || []).filter(m => m.audio)){ try{ const b = await vGet('m:' + m.id); if(b) voice['m:' + m.id] = await blobToData(b); }catch(e){} }
    download('Tappio_backup_' + stamp + '.json', JSON.stringify({app:'Tappio', version:2, exported:d.toISOString(), cards:S.cards, active:S.active, contacts:S.contacts, templates:S.templates, event:S.event, hook:S.hook, voice}, null, 1), 'application/json');
    msg('bkmsg','Backup downloaded. Keep it somewhere safe.');
  };
  $('bk-load').onclick = () => $('restore').click();
}
$('restore').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  try{
    const d = JSON.parse(await f.text());
    if(!['Tappio','TapCard'].includes(d.app) || !Array.isArray(d.contacts) || !Array.isArray(d.cards)) throw new Error('not a Tappio backup');
    const ids = new Set(S.contacts.map(c => c.id)), cids = new Set(S.cards.map(c => c.id));
    const newContacts = d.contacts.filter(c => c && c.id && !ids.has(c.id));
    const blank = S.cards.length === 1 && !hasProfile(S.cards[0]);
    const newCards = d.cards.filter(c => c && c.id && !cids.has(c.id));
    if(blank && newCards.length){ S.cards = newCards; S.active = Math.min(d.active || 0, newCards.length - 1); } else S.cards.push(...newCards);
    S.contacts = [...newContacts, ...S.contacts].sort((a,b) => (b.at || 0) - (a.at || 0));
    if(d.voice) for(const c of newContacts){ if(d.voice[c.id]){ try{ await vSet(c.id, await dataToBlob(d.voice[c.id])); }catch(e){ c.voice = false; } }
      for(const m of (c.meetings || [])) if(d.voice['m:' + m.id]){ try{ await vSet('m:' + m.id, await dataToBlob(d.voice['m:' + m.id])); }catch(e){ m.audio = false; } } }
    if(d.hook && !S.hook.url) S.hook = d.hook;
    if(Array.isArray(d.templates)){ const tids = new Set(S.templates.map(t => t.id)); S.templates.push(...d.templates.filter(t => t && t.id && !tids.has(t.id))); }
    save(); renderMine(); renderList();
    msg('bkmsg', 'Restored ' + newCards.length + ' card' + (newCards.length === 1 ? '' : 's') + ' and ' + newContacts.length + ' contact' + (newContacts.length === 1 ? '' : 's') + '. Nothing was overwritten.');
  }catch(err){ msg('bkmsg','That file isn\'t a Tappio backup.', true); }
});


// ---------- voice notes (stored on the phone in IndexedDB) ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('tapcard', 1); r.onupgradeneeded = () => r.result.createObjectStore('voice'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function vOp(mode, fn){ const db = await idb(); return new Promise((ok, no) => { const tx = db.transaction('voice', mode), st = tx.objectStore('voice'), r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => no(tx.error); }); }
const vSet = (id, blob) => vOp('readwrite', st => st.put(blob, id));
const vGet = id => vOp('readonly', st => st.get(id));
const vDel = id => vOp('readwrite', st => st.delete(id));
let rec = null;
let recSR = null, recText = '';
async function toggleRecord(btn, onDone){
  if(rec){ rec.stop(); return; }
  if(!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia){ btn.textContent = 'Voice notes aren\'t supported here'; return; }
  try{
    const st = await navigator.mediaDevices.getUserMedia({audio:true}), chunks = [];
    rec = new MediaRecorder(st);
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    recText = ''; recSR = liveSpeech(pro().lang || 'en-US', t => { recText += (recText ? ' ' : '') + t; }, () => {});
    rec.onstop = () => { st.getTracks().forEach(t => t.stop()); rec = null; recSR?.stop(); btn.classList.remove('on'); btn.textContent = 'Re-record'; clearTimeout(btn._t);
      setTimeout(() => onDone(new Blob(chunks, {type: chunks[0]?.type || 'audio/webm'}), recText.trim()), 400); };
    rec.start(); recSR?.start(); btn.classList.add('on'); btn.textContent = 'Stop recording'; navigator.vibrate?.(15);
    btn._t = setTimeout(() => rec && rec.stop(), 60000);   // max 1 minute
  }catch(e){ btn.textContent = 'Microphone permission denied'; }
}
function voicePreview(box, blob){
  box.querySelector('audio')?.remove();
  if(!blob) return;
  const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(blob); box.appendChild(a);
}
async function playVoice(c){ try{ const b = await vGet(c.id); if(!b) return; const a = new Audio(URL.createObjectURL(b)); a.play(); }catch(e){} }
const blobToData = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
const dataToBlob = async d => (await fetch(d)).blob();

// ---------- meeting invites ----------
const pad2 = n => String(n).padStart(2,'0');
const localInput = d => d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+'T'+pad2(d.getHours())+':'+pad2(d.getMinutes());
function openMeeting(c){
  const slots = (() => { const out = [], d = new Date(); d.setDate(d.getDate()+1); while(out.length < 3){ const w = d.getDay(); if(w >= 1 && w <= 5){ const x = new Date(d); x.setHours(out.length === 1 ? 14 : 10, 0, 0, 0); out.push(x); } d.setDate(d.getDate()+1); } return out; })();
  const me = S.cards.find(hasProfile) || {};
  openDlg('<h3>Meeting with '+esc(c.name || 'contact')+'</h3><p class="hint">Offer up to three times. They reply with the one that suits them.</p>' +
    '<div class="times">'+slots.map((d,i) => '<label>Option '+(i+1)+'<input type="datetime-local" id="m-t'+i+'" value="'+localInput(d)+'"></label>').join('')+'</div>' +
    '<div class="two" style="margin-top:12px"><label>Length<select id="m-len"><option value="30">30 min</option><option value="45">45 min</option><option value="60" selected>1 hour</option></select></label><label>Where<input id="m-where" placeholder="Office, café or Teams link" value="'+esc(me.adr || '')+'"></label></div>' +
    '<div class="acts">'+(digits(c.wa || c.tel) ? '<button class="pri" id="m-wa">Send options on WhatsApp</button>' : '')+(c.email ? '<button class="sec" id="m-mail">Send by email</button>' : '')+'<button class="sec" id="m-ics">Add option 1 to my calendar</button></div><div class="msg" id="mmsg"></div>');
  const opts = () => [0,1,2].map(i => $('m-t'+i).value).filter(Boolean).map(v => new Date(v));
  const fmt = d => d.toLocaleString(undefined, {weekday:'short', day:'numeric', month:'short', hour:'numeric', minute:'2-digit'});
  const text = () => { const first = (c.name || '').split(' ')[0], o = opts(), w = $('m-where').value.trim();
    return 'Hi ' + first + ', great to connect' + (c.event ? ' at ' + c.event : '') + '. Would any of these times work for a ' + $('m-len').value + '-minute meeting?\n\n' + o.map((d,i) => (i+1) + ') ' + fmt(d)).join('\n') + (w ? '\n\nWhere: ' + w : '') + '\n\nJust reply with the number that suits you.\n\n' + (me.name || '') + (hasProfile(me) ? '\n' + cardLink(me) : ''); };
  const advance = () => { if(['New','Contacted'].includes(stageOf(c))){ c.stage = 'Meeting'; } c.followedAt = Date.now(); save(); renderList(); };
  if($('m-wa')) $('m-wa').onclick = () => { advance(); location.href = 'https://wa.me/' + digits(c.wa || c.tel) + '?text=' + encodeURIComponent(text()); };
  if($('m-mail')) $('m-mail').onclick = () => { advance(); location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent('Meeting times' + (c.event ? ' — ' + c.event : '')) + '&body=' + encodeURIComponent(text()); };
  $('m-ics').onclick = () => {
    const d = opts()[0]; if(!d){ msg('mmsg','Pick a time first.', true); return; }
    const end = new Date(d.getTime() + Number($('m-len').value) * 60000), st = x => icsDate(x) + 'T' + pad2(x.getHours()) + pad2(x.getMinutes()) + '00';
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tappio//EN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid()+'@tapcard','DTSTAMP:'+st(new Date()),'DTSTART:'+st(d),'DTEND:'+st(end),
      'SUMMARY:'+icsEsc('Meeting: ' + (me.name ? me.name + ' / ' : '') + (c.name || 'contact')),'LOCATION:'+icsEsc($('m-where').value.trim()),
      'DESCRIPTION:'+icsEsc([c.title && c.org ? c.title + ', ' + c.org : c.org, c.tel, c.email, c.note].filter(Boolean).join('\n')),
      ...(c.email ? ['ATTENDEE;CN='+icsEsc(c.name || c.email)+';RSVP=TRUE:mailto:'+c.email] : []),
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Meeting','TRIGGER:-PT15M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
    download('Meeting_' + safeName(c.name) + '.ics', ics, 'text/calendar'); advance(); msg('mmsg','Added. Open the file to put it in your calendar.');
  };
}


// ---------- live speech-to-text (browser's built-in recogniser) ----------
const SRClass = window.SpeechRecognition || window.webkitSpeechRecognition;
// Android gives the microphone to one user at a time, so recording audio blocks live transcription there.
const MIC_SHARED = !/Android/i.test(navigator.userAgent);
const SR_ERR = {'not-allowed':'Microphone access for speech is blocked. Allow the microphone for this app in your phone settings.', 'service-not-allowed':'Speech recognition is turned off on this phone. Check that Google speech services are installed and enabled.', 'audio-capture':'Another app is using the microphone.', 'network':'Live transcript needs an internet connection. Retrying…', 'language-not-supported':'This language isn\'t supported for live transcript on this phone.'};
function liveSpeech(lang, onFinal, onInterim, onStatus){
  if(!SRClass) return null;
  let on = false, r = null, fails = 0;
  const say = m => { try{ onStatus?.(m); }catch(e){} };
  const make = () => {
    r = new SRClass(); r.lang = lang; r.continuous = true; r.interimResults = true;
    r.onresult = e => { fails = 0; say(''); let interim = ''; for(let i = e.resultIndex; i < e.results.length; i++){ const t = e.results[i][0].transcript.trim(); if(!t) continue; if(e.results[i].isFinal) onFinal(t); else interim += t + ' '; } onInterim(interim.trim()); };
    r.onend = () => { if(on) setTimeout(() => { if(!on) return; try{ make(); r.start(); }catch(e){} }, Math.min(250 * 2 ** fails, 5000)); };   // keep listening through pauses
    r.onerror = e => {
      if(e.error === 'no-speech' || e.error === 'aborted') return;
      fails++; say(SR_ERR[e.error] || ('Live transcript error: ' + e.error));
      if(e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'language-not-supported' || fails > 8) on = false;
    };
  };
  return { start(){ on = true; make(); try{ r.start(); }catch(e){} }, stop(){ on = false; try{ r.stop(); }catch(e){} } };
}

// ---------- Pro settings (AI key stays on this phone; sent only to Anthropic) ----------
const PROKEY = 'tappio-pro';
const pro = () => { try{ return JSON.parse(localStorage.getItem(PROKEY) || '{}'); }catch(e){ return {}; } };
const setPro = v => { try{ localStorage.setItem(PROKEY, JSON.stringify(v)); }catch(e){} };
const hasAI = () => !!(pro().key || '').startsWith('sk-');
function openPro(){
  const P = pro();
  openDlg('<h3>Tappio Pro <span class="aibadge">PRO</span></h3><p class="hint">AI meeting summaries: a clear recap, decisions, action items with owners and dates, a suggested lead rating and a ready-to-send follow-up message.</p>' +
    '<div class="hook"><h4>Early access: use your own AI key</h4><p class="hint" style="margin:0">Paste an Anthropic API key from console.anthropic.com. It\'s stored only on this phone and sent only to Anthropic when you summarise. Usage is billed to that key (usually a few fils per meeting).</p>' +
    '<label>API key<input id="pk" type="password" autocomplete="off" placeholder="sk-ant-…" value="'+esc(P.key || '')+'"></label>' +
    '<label>AI model<select id="pm"><option value="claude-haiku-5-5">Fast and low cost</option><option value="claude-sonnet-5-5">Most detailed</option></select></label>' +
    '<label>Meeting language<select id="pl"><option value="en-US">English</option><option value="ar-AE">العربية — Arabic</option><option value="en-GB">English (UK)</option><option value="hi-IN">हिन्दी — Hindi</option></select></label>' +
    '<div class="acts" style="margin-top:0"><button class="pri" id="ps">Save</button><button class="sec" id="pt">Test key</button>'+(P.key ? '<button class="sec" id="pr">Remove key</button>' : '')+'</div></div>' +
    '<p class="hint" style="margin-top:14px">Without a key, Tappio still makes a free summary on your phone, with key points, action items, amounts and dates.</p><div class="msg" id="pmsg"></div>');
  $('pm').value = P.model || 'claude-haiku-5-5'; $('pl').value = P.lang || 'en-US';
  const keep = () => { const k = $('pk').value.trim(); if(k && !k.startsWith('sk-')){ msg('pmsg','That doesn\'t look like an Anthropic key (it starts with sk-ant-).', true); return false; } setPro({key:k, model:$('pm').value, lang:$('pl').value}); return true; };
  $('ps').onclick = () => { if(keep()) msg('pmsg', hasAI() ? 'Saved. AI summaries are on.' : 'Saved. Using free on-phone summaries.'); };
  $('pt').onclick = async () => { if(!keep() || !hasAI()){ msg('pmsg','Add a key first.', true); return; } msg('pmsg','Testing…'); try{ await callAI('Reply with the single word OK.', 10); msg('pmsg','Key works. AI summaries are on.'); }catch(e){ msg('pmsg','The key didn\'t work: ' + e.message, true); } };
  if($('pr')) $('pr').onclick = () => { setPro({model:$('pm').value, lang:$('pl').value}); openPro(); };
}
async function callAI(prompt, max){
  const P = pro();
  const r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', headers:{'content-type':'application/json', 'x-api-key':P.key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'},
    body: JSON.stringify({model:P.model || 'claude-haiku-5-5', max_tokens:max || 1500, messages:[{role:'user', content:prompt}]})});
  const d = await r.json().catch(() => ({}));
  if(!r.ok) throw new Error(d?.error?.message || ('HTTP ' + r.status));
  return (d.content || []).map(b => b.text || '').join('');
}

// ---------- summaries ----------
const STOP = new Set('next last over around about into also great thanks thank stopping please three four five first second year years month week day days time a an the and or but if then so to of in on at by for with from as is are was were be been being it its this that these those i you he she we they me him her us them my your our their mine yours what which who whom when where why how all any both each few more most other some such no nor not only own same than too very can will just don should now um uh like yeah okay ok yes also really actually about would could there here have has had do does did get got go going one two know think want let well right sure thing things lot'.split(' '));
const AMOUNT = /(?:AED|USD|EUR|GBP|SAR|\$|€|£|dhs?)\s?\d[\d,.]*\s?(?:k|m|million|thousand)?|\d[\d,.]*\s?(?:k|m)?\s?(?:AED|dirhams?|dollars?|euros?|pounds?|riyals?)|\d[\d,.]*\s?(?:percent|%)|\d[\d,.]*\s?(?:million|thousand|units|pieces|pcs|halls?|stands?|sqm|square met(?:er|re)s?|people|guests|delegates)/gi;
const DATEW = /\b(?:today|tomorrow|tonight|next (?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this (?:week|month|friday|monday|weekend)|end of (?:the )?(?:week|month|year|quarter)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s?\d{0,2}(?:st|nd|rd|th)?|q[1-4]|\d{1,2}(?:st|nd|rd|th)(?: of \w+)?|in (?:two|three|\d+) (?:days|weeks|months))\b/gi;
const DATE1 = new RegExp(DATEW.source, 'i');
const ACTION = /\b(?:i will|i'll|we will|we'll|you will|you'll|going to|need to|needs to|have to|has to|should|must|let's|let us|please|send|share|email|call|follow up|schedule|book|arrange|prepare|deliver|confirm|check|review|quote|proposal|introduce|connect|visit|meet)\b|سأرسل|سنرسل|يجب|موعد|نرسل|اتصل/i;
const HOTW = /\b(?:urgent|asap|ready to|sign|order|purchase|buy|budget approved|this month|immediately|contract|deposit|confirm)\b/i, COLDW = /\b(?:not interested|no budget|maybe later|maybe next year|just looking|not now|too expensive|no need)\b/i;
function sentences(text){
  return text.split(/\n+/).flatMap(l => l.replace(/^\[(NOTE|VOICE NOTE|MEETING[^\]]*)\]\s*/,'').split(/(?<=[.!?؟])\s+/)).map(x => x.replace(/\s+/g,' ').trim()).filter(x => x.split(' ').length >= 3);
}
function localSummary(text, c, meta){
  const ss = sentences(text), words = text.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
  const freq = {}; for(const w of words) if(w.length > 3 && !STOP.has(w) && !/\d/.test(w) && !DATE1.test(w)) freq[w] = (freq[w] || 0) + 1;
  const top = Object.entries(freq).sort((a,b) => b[1] - a[1]);
  const score = x => { const ws = x.toLowerCase().match(/[\p{L}\p{N}']+/gu) || []; let s = ws.reduce((a,w) => a + (freq[w] || 0), 0) / Math.sqrt(ws.length + 1); if(x.match(AMOUNT)) s += 3; if(x.match(DATEW)) s += 2; return s; };
  const ranked = ss.map((x,i) => [x, score(x), i]).sort((a,b) => b[1] - a[1]);
  const keyPts = ranked.slice(0, Math.min(5, Math.max(2, Math.ceil(ss.length / 4)))).sort((a,b) => a[2] - b[2]).map(r => r[0]);
  const actions = [...new Set(ss.filter(x => ACTION.test(x)))].slice(0, 6);
  const amounts = [...new Set((text.match(AMOUNT) || []).map(x => x.trim()))].slice(0, 6), dates = [...new Set((text.match(DATEW) || []).map(x => x.trim().toLowerCase()))].slice(0, 6);
  const topics = top.slice(0, 5).map(t => t[0]);
  const rating = COLDW.test(text) ? 'cold' : (HOTW.test(text) || (amounts.length && dates.length)) ? 'hot' : 'warm';
  const mins = Math.max(1, Math.round((meta.dur || 0) / 60));
  const who = c ? (c.name || 'a contact') + (c.org ? ' (' + c.org + ')' : '') : 'a contact';
  const summary = (meta.dur ? mins + '-minute' : 'A') + (meta.dur ? ' conversation' : ' set of notes') + ' with ' + who + (c?.event ? ' at ' + c.event : '') + (topics.length ? ', mainly about ' + topics.slice(0,3).join(', ') : '') + '.' + (amounts.length ? ' Figures mentioned: ' + amounts.slice(0,3).join(', ') + '.' : '') + (dates.length ? ' Timing: ' + dates.slice(0,3).join(', ') + '.' : '');
  const first = (c?.name || '').split(' ')[0];
  const follow = 'Hi ' + first + ', thanks for your time' + (c?.event ? ' at ' + c.event : '') + '. A quick recap of what we discussed:\n' + keyPts.slice(0,3).map(k => '• ' + k).join('\n') + (actions.length ? '\n\nNext steps:\n' + actions.slice(0,3).map(a => '• ' + a).join('\n') : '') + '\n\nBest regards,\n' + ((S.cards.find(hasProfile) || {}).name || '');
  return {title: 'Meeting with ' + (c?.name || 'contact'), summary, key_points:keyPts, action_items:actions.map(a => ({task:a})), decisions:[], amounts, dates, topics, rating, next_step: actions[0] || '', follow_up_message: follow, ai:false};
}
async function aiSummary(text, c, meta){
  const me = S.cards.find(hasProfile) || {};
  const prompt = 'You turn conversations captured at trade shows and business meetings into a crisp summary for a salesperson.\n' +
    'My name: ' + (me.name || 'me') + (me.org ? ', ' + me.org : '') + '.\nOther person: ' + (c ? [c.name, c.title, c.org].filter(Boolean).join(', ') : 'unknown') + (c?.event ? '. Met at: ' + c.event : '') + '.\n' +
    (meta.dur ? 'Length: ' + Math.round(meta.dur/60) + ' minutes.\n' : '') + 'The transcript comes from automatic speech recognition, so it has no punctuation and some words may be wrong. Typed notes are marked [NOTE].\n\n<transcript>\n' + text.slice(0, 60000) + '\n</transcript>\n\n' +
    'Reply with JSON only, no prose, in the same language as the transcript, using exactly these keys:\n{"title": short title, "summary": 2-3 sentence overview, "key_points": [up to 6 strings], "decisions": [strings], "action_items": [{"task": string, "owner": "me" | "them" | name, "due": string or ""}], "amounts": [figures mentioned], "dates": [dates mentioned], "rating": "hot" | "warm" | "cold", "next_step": one sentence, "follow_up_message": a short friendly follow-up message from me to them, signed with my name}';
  const raw = await callAI(prompt, 1800), j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  return {...j, key_points:j.key_points || [], decisions:j.decisions || [], action_items:(j.action_items || []).map(a => typeof a === 'string' ? {task:a} : a), amounts:j.amounts || [], dates:j.dates || [], ai:true};
}
async function summarise(text, c, meta){
  if(hasAI()){ try{ return await aiSummary(text, c, meta); }catch(e){ const s = localSummary(text, c, meta); s.aiError = e.message; return s; } }
  return localSummary(text, c, meta);
}
const fmtDur = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
function summaryHtml(m){
  const s = m.summary || {}, rl = RATE[s.rating];
  return '<div class="sum"><div class="meta"><span>'+esc(new Date(m.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+'</span>'+(m.dur ? '<span>'+fmtDur(m.dur)+'</span>' : '')+(s.ai ? '<span class="aibadge">AI SUMMARY</span>' : '<span>On-phone summary</span>')+(rl ? '<span style="background:'+rl[1]+';color:#fff;border-color:'+rl[1]+'">'+rl[0]+' lead</span>' : '')+'</div>' +
    (s.aiError ? '<div class="msg bad" style="margin-top:10px">AI summary failed ('+esc(s.aiError)+'). Showing the free summary.</div>' : '') +
    '<p class="ov">'+esc(s.summary || '')+'</p>' +
    (s.key_points?.length ? '<h4>Key points</h4><ul>'+s.key_points.map(k => '<li>'+esc(k)+'</li>').join('')+'</ul>' : '') +
    (s.decisions?.length ? '<h4>Decisions</h4><ul>'+s.decisions.map(k => '<li>'+esc(k)+'</li>').join('')+'</ul>' : '') +
    (s.action_items?.length ? '<h4>Action items</h4><ul class="acts2">'+s.action_items.map((a,i) => '<li><input type="checkbox" data-done="'+i+'"'+(m.done?.[i] ? ' checked' : '')+'><span>'+esc(a.task)+(a.owner ? ' <b>· '+esc(a.owner)+'</b>' : '')+(a.due ? ' <em>· '+esc(a.due)+'</em>' : '')+'</span></li>').join('')+'</ul>' : '') +
    (s.amounts?.length || s.dates?.length ? '<h4>Mentioned</h4><div class="meta">'+[...(s.amounts||[]), ...(s.dates||[])].map(x => '<span>'+esc(x)+'</span>').join('')+'</div>' : '') +
    (s.next_step ? '<h4>Next step</h4><p style="margin:0">'+esc(s.next_step)+'</p>' : '') +
    (m.text ? '<details><summary>Full transcript</summary><pre>'+esc(m.text)+'</pre></details>' : '') + '</div>';
}
function openSummary(c, m){
  const s = m.summary || {};
  openDlg('<h3>'+esc(s.title || 'Meeting summary')+'</h3>' + summaryHtml(m) +
    '<div class="acts">' + (s.follow_up_message ? '<button class="pri" id="sm-send">Send recap</button>' : '') + '<button class="sec" id="sm-copy">Copy summary</button>' + (m.audio ? '<button class="sec" id="sm-play">▶ Recording</button>' : '') +
    (!s.ai && hasAI() && m.text ? '<button class="sec" id="sm-ai">Redo with AI</button>' : '') + (s.rating && c.rating !== s.rating ? '<button class="sec" id="sm-rate">Set as '+RATE[s.rating][0]+' lead</button>' : '') + '<button class="sec" id="sm-del">Delete</button></div><div class="msg" id="smmsg"></div>');
  $('dlgbody').querySelectorAll('[data-done]').forEach(x => x.onchange = () => { m.done = m.done || {}; m.done[x.dataset.done] = x.checked; save(); });
  const plain = () => [s.title, s.summary, s.key_points?.length && 'Key points:\n' + s.key_points.map(k => '• ' + k).join('\n'), s.decisions?.length && 'Decisions:\n' + s.decisions.map(k => '• ' + k).join('\n'), s.action_items?.length && 'Action items:\n' + s.action_items.map(a => '• ' + a.task + (a.owner ? ' (' + a.owner + ')' : '') + (a.due ? ' — ' + a.due : '')).join('\n'), s.next_step && 'Next step: ' + s.next_step].filter(Boolean).join('\n\n');
  $('sm-copy').onclick = async () => { try{ await navigator.clipboard.writeText(plain()); msg('smmsg','Copied.'); }catch(e){ msg('smmsg','Copy was blocked.', true); } };
  if($('sm-send')) $('sm-send').onclick = () => {
    const t = s.follow_up_message; c.followedAt = Date.now(); if(stageOf(c) === 'New') c.stage = 'Contacted'; save(); renderList();
    if(digits(c.wa || c.tel)) location.href = 'https://wa.me/' + digits(c.wa || c.tel) + '?text=' + encodeURIComponent(t);
    else if(c.email) location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent('Recap: ' + (s.title || 'our meeting')) + '&body=' + encodeURIComponent(t);
    else navigator.clipboard?.writeText(t).then(() => msg('smmsg','Recap copied. This contact has no phone or email.'));
  };
  if($('sm-play')) $('sm-play').onclick = async () => { try{ const b = await vGet('m:' + m.id); if(b) new Audio(URL.createObjectURL(b)).play(); }catch(e){} };
  if($('sm-ai')) $('sm-ai').onclick = async () => { $('sm-ai').innerHTML = '<span class="spin"></span>'; m.summary = await summarise(m.text, c, m); save(); openSummary(c, m); };
  if($('sm-rate')) $('sm-rate').onclick = () => { c.rating = s.rating; save(); renderList(); $('sm-rate').remove(); };
  let armed = 0;
  $('sm-del').onclick = () => { if(Date.now() - armed > 3000){ armed = Date.now(); $('sm-del').textContent = 'Tap again to delete'; return; } c.meetings = (c.meetings || []).filter(x => x !== m); if(m.audio) vDel('m:' + m.id).catch(() => {}); save(); dlg.close(); renderList(); };
}
function openNotes(c){
  const ms = (c.meetings || []).slice().sort((a,b) => b.at - a.at);
  openDlg('<h3>Notes with '+esc(c.name || 'contact')+'</h3>' +
    '<div class="crm">' + ms.map(m => '<button type="button" data-m="'+esc(m.id)+'"><span class="ic" style="background:'+(m.summary?.ai ? '#c9973f' : '#0b5cc4')+'">'+(m.summary?.ai ? 'AI' : (m.kind === 'all' ? 'ALL' : 'MTG'))+'</span><span>'+esc(m.summary?.title || 'Meeting')+'<small>'+esc(new Date(m.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+(m.dur ? ' · ' + fmtDur(m.dur) : '')+'</small></span></button>').join('') + '</div>' +
    '<div class="acts"><button class="pri" id="nt-new">Start instant meeting</button>' + (allNotesText(c) ? '<button class="sec" id="nt-all">Summarise all notes</button>' : '') + '</div>');
  $('dlgbody').querySelectorAll('[data-m]').forEach(b => b.onclick = () => openSummary(c, c.meetings.find(m => m.id === b.dataset.m)));
  $('nt-new').onclick = () => { dlg.close(); openMeetingMode(c); };
  if($('nt-all')) $('nt-all').onclick = () => summariseAll(c);
}
function allNotesText(c){
  return [c.note && '[NOTE] ' + c.note, c.voiceText && '[VOICE NOTE] ' + c.voiceText, ...(c.meetings || []).filter(m => m.kind !== 'all' && m.text).map(m => '[MEETING ' + new Date(m.at).toLocaleDateString() + '] ' + m.text)].filter(Boolean).join('\n\n');
}
async function summariseAll(c){
  const text = allNotesText(c); if(!text) return;
  $('dlgbody').innerHTML = '<p style="padding:30px;text-align:center"><span class="spin"></span><br><br>Summarising everything about '+esc(c.name || 'this contact')+'…</p>';
  const m = {id:uid(), at:Date.now(), dur:0, kind:'all', text};
  m.summary = await summarise(text, c, m); m.summary.title = (m.summary.title && m.summary.ai ? m.summary.title : 'Everything about ' + (c.name || 'contact'));
  c.meetings = [...(c.meetings || []), m]; save(); renderList(); openSummary(c, m);
}

// ---------- instant meeting mode ----------
let MT = null;
function openMeetingMode(c){
  const lang = pro().lang || 'en-US';
  MT = {c, lang, text:'', parts:[], notes:[], started:0, elapsed:0, paused:false, rec:null, chunks:[], sr:null, stream:null, tick:0, ac:null};
  const el = $('meet'); el.hidden = false; $('nav').hidden = true;
  el.innerHTML = '<div class="top2"><h2>'+(c ? 'Meeting with '+esc(c.name || 'contact') : 'Instant meeting')+'</h2><button type="button" class="x" id="mx" aria-label="Cancel meeting">×</button></div>' +
    '<div class="langs2" style="display:flex;justify-content:center;margin-top:10px"><div class="mode" id="mlang"><button type="button" data-l="en-US">English</button><button type="button" data-l="ar-AE">عربي</button></div></div>' +
    '<div class="tm" id="mtm">0:00</div><div class="st" id="mst">Ready when you are</div><div class="lv" id="mlv">'+'<b></b>'.repeat(18)+'</div>' +
    '<div class="tx" id="mtx"></div>' +
    '<div class="row"><button type="button" id="mgo" class="stop">Start recording</button></div>';
  const setL = l => { MT.lang = l; $('mlang').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l)); };
  setL(lang.startsWith('ar') ? 'ar-AE' : 'en-US');
  $('mlang').onclick = e => { const b = e.target.closest('[data-l]'); if(b && !MT.started) setL(b.dataset.l); };
  $('mx').onclick = () => { if(MT.started && !confirmCancel()) return; endMeeting(false); };
  $('mgo').onclick = startMeeting;
  if(!SRClass) $('mst').textContent = 'Live transcript isn\'t available in this browser. You can still record and type notes.';
}
let cancelArm = 0;
function confirmCancel(){ if(Date.now() - cancelArm < 3000) return true; cancelArm = Date.now(); $('mst').textContent = 'Tap × again to discard this meeting'; return false; }
function drawTranscript(interim){
  const box = $('mtx'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = MT.parts.map(p => p.note ? '<span class="nt">✎ '+esc(p.t)+'</span>' : esc(p.t) + ' ').join('') + (interim ? '<span class="int">'+esc(interim)+'</span>' : '');
  box.dir = MT.lang.startsWith('ar') ? 'rtl' : 'ltr';
  if(atEnd) box.scrollTop = box.scrollHeight;
}
const mtSpeech = () => liveSpeech(MT.lang, t => { MT.parts.push({t}); drawTranscript(''); }, i => { MT.heard = Date.now(); drawTranscript(i); }, m => { if(MT) MT.srMsg = m; });
async function startMeeting(){
  const record = MIC_SHARED || !SRClass;
  if(record){
    try{ MT.stream = await navigator.mediaDevices.getUserMedia({audio:true}); }catch(e){ $('mst').textContent = 'Microphone permission is needed to record.'; return; }
    try{ MT.rec = new MediaRecorder(MT.stream); MT.rec.ondataavailable = e => e.data.size && MT.chunks.push(e.data); MT.rec.start(1000); }catch(e){ MT.rec = null; }
  }
  MT.sr = mtSpeech(); MT.sr?.start();
  try{ const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 64; ac.createMediaStreamSource(MT.stream).connect(an); MT.ac = ac; MT.an = an; }catch(e){}
  MT.started = Date.now(); keepAwake(); navigator.vibrate?.(20);
  $('mlang').parentElement.hidden = true;
  $('mgo').parentElement.innerHTML = '<button type="button" id="mpause">Pause</button><button type="button" id="mnote">Add note</button><button type="button" id="mstop" class="stop">Stop &amp; summarise</button>';
  $('mpause').onclick = togglePause; $('mnote').onclick = addNote; $('mstop').onclick = () => endMeeting(true);
  const bars = [...$('mlv').children], buf = new Uint8Array(32);
  const loop = () => {
    if(!MT) return;
    const el = MT.elapsed + (MT.paused ? 0 : (Date.now() - MT.started) / 1000);
    $('mtm').textContent = fmtDur(el);
    $('mst').innerHTML = MT.paused ? '<i class="p"></i> Paused' : MT.srMsg ? '<i class="p"></i> ' + esc(MT.srMsg) : '<i></i> ' + (MT.rec ? 'Recording' : 'Listening') + (MT.sr ? ' · live transcript on' : '');
    if(!MT.an && !MT.paused && Date.now() - (MT.heard || 0) < 600) bars.forEach(b => b.style.height = (8 + Math.random() * 24) + 'px');
    else if(MT.an && !MT.paused){ MT.an.getByteFrequencyData(buf); bars.forEach((b,i) => b.style.height = (6 + buf[i % 32] / 255 * 28) + 'px'); } else bars.forEach(b => b.style.height = '6px');
    MT.tick = requestAnimationFrame(loop);
  };
  loop();
}
function togglePause(){
  if(!MT.paused){ MT.elapsed += (Date.now() - MT.started) / 1000; MT.paused = true; MT.rec?.state === 'recording' && MT.rec.pause(); MT.sr?.stop(); $('mpause').textContent = 'Resume'; }
  else { MT.started = Date.now(); MT.paused = false; MT.rec?.state === 'paused' && MT.rec.resume(); MT.sr = mtSpeech(); MT.sr?.start(); $('mpause').textContent = 'Pause'; }
}
function addNote(){
  const row = $('mnote').parentElement;
  if($('mnin')) return;
  const f = document.createElement('form'); f.style.cssText = 'display:flex;gap:8px;width:100%';
  f.innerHTML = '<input id="mnin" placeholder="Type a quick note…" style="flex:1;background:#ffffff1f;color:#fff;border-color:#ffffff33"><button type="submit" style="background:#fff;color:#0a2a5e">Add</button>';
  row.before(f); $('mnin').focus();
  f.onsubmit = e => { e.preventDefault(); const t = $('mnin').value.trim(); if(t){ MT.parts.push({t, note:true}); drawTranscript(''); } f.remove(); };
}
async function endMeeting(keep){
  if(!MT) return;
  cancelAnimationFrame(MT.tick);
  const dur = Math.round(MT.elapsed + (MT.paused || !MT.started ? 0 : (Date.now() - MT.started) / 1000));
  MT.sr?.stop();
  const audio = await new Promise(ok => { if(!MT.rec || MT.rec.state === 'inactive') return ok(null); MT.rec.onstop = () => ok(new Blob(MT.chunks, {type:MT.chunks[0]?.type || 'audio/webm'})); MT.rec.stop(); });
  MT.stream?.getTracks().forEach(t => t.stop()); try{ MT.ac?.close(); }catch(e){}
  try{ wake?.release(); }catch(e){} wake = null;
  const {c, parts, lang} = MT; MT = null;
  $('meet').hidden = true; $('nav').hidden = !$('v-view').hidden;
  if(!keep) return;
  await new Promise(r => setTimeout(r, 500));
  const text = parts.map(p => p.note ? '[NOTE] ' + p.t : p.t).join('\n');
  if(!text.trim() && !audio){ return; }
  const m = {id:uid(), at:Date.now(), dur, lang, text, audio:!!audio};
  if(audio){ try{ await vSet('m:' + m.id, audio); }catch(e){ m.audio = false; } }
  if(c) finishMeeting(c, m); else pickContactFor(m);
}
async function finishMeeting(c, m){
  openDlg('<p style="padding:30px;text-align:center"><span class="spin"></span><br><br>'+(hasAI() ? 'Writing your AI summary…' : 'Summarising on your phone…')+'</p>');
  m.summary = m.text.trim() ? await summarise(m.text, c, m) : {title:'Meeting recording', summary:'Recording saved. No speech was transcribed, so there\'s nothing to summarise yet.', key_points:[], action_items:[]};
  c.meetings = [...(c.meetings || []), m];
  if(stageOf(c) === 'New') { c.stage = 'Contacted'; c.stageAt = Date.now(); }
  save(); renderList(); openSummary(c, m);
}
function pickContactFor(m){
  const recent = S.contacts.slice(0, 8);
  openDlg('<h3>Who was the meeting with?</h3><p class="hint">Attach the notes to a contact.</p><div class="crm">' + recent.map(c => '<button type="button" data-id="'+esc(c.id)+'"><span class="mono" style="width:36px;height:36px;font-size:13px">'+esc(initials(c.name))+'</span><span>'+esc(c.name || c.email || 'Contact')+'<small>'+esc([c.org, c.event].filter(Boolean).join(' · '))+'</small></span></button>').join('') + '</div>' +
    '<form id="pcf" style="margin-top:16px"><p class="sect" style="margin:0">Or a new contact</p><div class="two"><label>Name<input id="pc-name" required></label><label>Company<input id="pc-org"></label></div><div class="acts"><button class="pri" type="submit">Save meeting</button></div></form>');
  $('dlgbody').querySelectorAll('[data-id]').forEach(b => b.onclick = () => finishMeeting(S.contacts.find(c => c.id === b.dataset.id), m));
  $('pcf').onsubmit = e => { e.preventDefault(); const c = {name:$('pc-name').value.trim(), org:$('pc-org').value.trim(), event:S.event.on ? S.event.name : '', stage:'New', at:Date.now(), id:uid()}; S.contacts.unshift(c); save(); autoHook(c); finishMeeting(c, m); };
}

// ---------- CRM exports + webhook ----------
const split = n => { const p = (n || '').trim().split(/\s+/); return p.length > 1 ? [p.slice(0,-1).join(' '), p[p.length-1]] : [p[0] || '', '']; };
const leadNote = c => [c.event && 'Met at ' + c.event, c.rating && 'Rating: ' + RATE[c.rating][0], c.note, c.li && 'LinkedIn: ' + c.li].filter(Boolean).join(' | ');
const CRMS = {
  hubspot: {label:'HubSpot', col:'#ff7a59', sub:'Contacts → Import → File from computer',
    head:['First Name','Last Name','Email','Phone Number','Company Name','Job Title','Website URL','Lead Status','Lifecycle Stage','Message'],
    row:c => { const [f,l] = split(c.name), st = stageOf(c); return [f,l,c.email,c.tel,c.org,c.title,c.url,{New:'New',Contacted:'Attempted to contact',Meeting:'Connected',Proposal:'Open deal',Won:'Open deal',Lost:'Unqualified'}[st],{Won:'Customer',Proposal:'Opportunity'}[st] || 'Lead',leadNote(c)]; }},
  salesforce: {label:'Salesforce', col:'#00a1e0', sub:'Setup → Data Import Wizard → Leads',
    head:['First Name','Last Name','Company','Title','Email','Phone','Website','Lead Source','Lead Status','Rating','Description'],
    row:c => { const [f,l] = split(c.name); return [f,l || f,c.org || '[not provided]',c.title,c.email,c.tel,c.url,'Trade Show',{New:'Open - Not Contacted',Contacted:'Working - Contacted',Meeting:'Working - Contacted',Proposal:'Working - Contacted',Won:'Closed - Converted',Lost:'Closed - Not Converted'}[stageOf(c)],c.rating ? RATE[c.rating][0] : '',leadNote(c)]; }},
  zoho: {label:'Zoho CRM', col:'#e42527', sub:'Leads → Import Leads → From file',
    head:['First Name','Last Name','Company','Designation','Email','Phone','Website','Lead Source','Lead Status','Description'],
    row:c => { const [f,l] = split(c.name); return [f,l || f,c.org,c.title,c.email,c.tel,c.url,'Trade Show',{New:'Not Contacted',Contacted:'Contacted',Meeting:'Pre-Qualified',Proposal:'Pre-Qualified',Won:'Pre-Qualified',Lost:'Lost Lead'}[stageOf(c)],leadNote(c)]; }},
  dynamics: {label:'Dynamics 365', col:'#002050', sub:'Leads → Import from Excel/CSV',
    head:['Topic','First Name','Last Name','Company Name','Job Title','Email','Business Phone','Website','Lead Source','Rating','Description'],
    row:c => { const [f,l] = split(c.name); return [(c.event ? c.event + ' — ' : '') + (c.org || c.name || 'Lead'),f,l || f,c.org,c.title,c.email,c.tel,c.url,'Trade Show',c.rating ? RATE[c.rating][0] : '',leadNote(c)]; }},
  pipedrive: {label:'Pipedrive', col:'#1a1a1a', sub:'Leads Inbox → Import data → Spreadsheet',
    head:['Lead - Title','Person - Name','Person - Email','Person - Phone','Organization - Name','Lead - Labels','Note - Content'],
    row:c => [(c.org || c.name) + (c.event ? ' — ' + c.event : ''),c.name,c.email,c.tel,c.org,c.rating ? RATE[c.rating][0] : '',leadNote(c)]},
  sheet: {label:'Excel / Google Sheets', col:'#188038', sub:'All fields, including stage and rating',
    head:['Name','Job title','Company','Phone','Email','Website','LinkedIn','Where met','Rating','Stage','Note','Saved','Follow up','Followed up'],
    row:c => [c.name,c.title,c.org,c.tel,c.email,c.url,c.li,c.event,c.rating ? RATE[c.rating][0] : '',stageOf(c),c.note,new Date(c.at).toLocaleString(),c.remindAt ? new Date(c.remindAt).toLocaleDateString() : '',c.followedAt ? new Date(c.followedAt).toLocaleDateString() : '']},
};
const visible = () => { const q = $('q').value.trim().toLowerCase(); return S.contacts.filter(c => contactMatches(c, q)); };
function exportFor(key){
  const rows = visible(); if(!rows.length) return false;
  const k = CRMS[key];
  download('Tappio_' + k.label.replace(/[^A-Za-z0-9]+/g,'_') + '.csv', '\ufeff' + [k.head, ...rows.map(k.row)].map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  return true;
}
const hookPayload = c => { const [f,l] = split(c.name); return {source:'Tappio', first_name:f, last_name:l, name:c.name || '', title:c.title || '', company:c.org || '', email:c.email || '', phone:c.tel || '', website:c.url || '', linkedin:c.li || '', event:c.event || '', rating:c.rating || '', stage:stageOf(c), note:c.note || '', met_at:new Date(c.at).toISOString()}; };
async function sendHook(list){
  if(!/^https:\/\//i.test(S.hook.url || '')) return 0;
  let n = 0;
  for(const c of list){ try{ await fetch(S.hook.url, {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=UTF-8'}, body:JSON.stringify(hookPayload(c))}); c.syncedAt = Date.now(); n++; }catch(e){} }
  save(); return n;
}
const autoHook = c => { if(S.hook.auto && S.hook.url) sendHook([c]); };
function openCrm(){
  const n = visible().length, filtered = n !== S.contacts.length;
  openDlg('<h3>Export &amp; CRM</h3><p class="hint">Download a file that your CRM imports directly, with stages and ratings already mapped. ' + (filtered ? '<b>' + n + ' contacts</b> match your current filters.' : 'Exports all <b>' + n + '</b> contacts.') + '</p>' +
    '<div class="crm">' + Object.entries(CRMS).map(([k,v]) => '<button type="button" data-crm="'+k+'"><span class="ic" style="background:'+v.col+'">'+esc(v.label.slice(0,2).toUpperCase())+'</span><span>'+esc(v.label)+'<small>'+esc(v.sub)+'</small></span></button>').join('') +
    '<button type="button" data-crm="vcf"><span class="ic" style="background:#495057">VCF</span><span>Phone contacts<small>One .vcf file with everyone</small></span></button></div>' +
    '<div class="hook"><h4>Send leads automatically</h4><p class="hint" style="margin:0">Paste a webhook URL from Zapier, Make, Power Automate or your CRM\'s workflow tool. Tappio sends each new lead straight to it.</p>' +
    '<label>Webhook URL<input id="h-url" type="url" placeholder="https://hooks.zapier.com/…" value="'+esc(S.hook.url || '')+'"></label>' +
    '<label class="sw2"><input type="checkbox" id="h-auto"'+(S.hook.auto ? ' checked' : '')+'> Send every new lead automatically</label>' +
    '<div class="acts" style="margin-top:0"><button class="pri" id="h-save">Save</button><button class="sec" id="h-test">Send test lead</button><button class="sec" id="h-all">Send '+n+' now</button></div></div><div class="msg" id="crmmsg"></div>');
  $('dlgbody').querySelectorAll('[data-crm]').forEach(b => b.onclick = () => {
    if(!n){ msg('crmmsg','No contacts to export yet.', true); return; }
    if(b.dataset.crm === 'vcf') download('Tappio_contacts.vcf', visible().map(vcard).join('\r\n'), 'text/vcard'); else exportFor(b.dataset.crm);
    msg('crmmsg', (CRMS[b.dataset.crm] ? CRMS[b.dataset.crm].label : 'Contacts') + ' file downloaded.' + (CRMS[b.dataset.crm] && b.dataset.crm !== 'sheet' ? ' Import it under ' + CRMS[b.dataset.crm].sub + '.' : ''));
  });
  const keep = () => { const u = $('h-url').value.trim(); if(u && !/^https:\/\//i.test(u)){ msg('crmmsg','The webhook URL must start with https://', true); return false; } S.hook = {url:u, auto:$('h-auto').checked && !!u}; save(); return true; };
  $('h-save').onclick = () => { if(keep()) msg('crmmsg', S.hook.url ? 'Saved.' + (S.hook.auto ? ' New leads will be sent automatically.' : '') : 'Webhook removed.'); };
  $('h-test').onclick = async () => { if(!keep() || !S.hook.url){ msg('crmmsg','Add a webhook URL first.', true); return; } await sendHook([{name:'Test Lead', title:'Sample', org:'Tappio test', email:'test@example.com', tel:'+971500000000', event:S.event.name || 'Test event', rating:'warm', note:'Test from Tappio', at:Date.now()}]); msg('crmmsg','Test lead sent. Check that it arrived in your CRM or Zap.'); };
  $('h-all').onclick = async () => { if(!keep() || !S.hook.url){ msg('crmmsg','Add a webhook URL first.', true); return; } const k = await sendHook(visible()); msg('crmmsg', k + ' lead' + (k === 1 ? '' : 's') + ' sent.'); };
}

// ---------- app lock (PIN + Face ID / fingerprint) ----------
const LOCKKEY = 'tapcard-lock';
const getLock = () => { try{ return JSON.parse(localStorage.getItem(LOCKKEY) || 'null'); }catch(e){ return null; } };
const setLock = v => { try{ v ? localStorage.setItem(LOCKKEY, JSON.stringify(v)) : localStorage.removeItem(LOCKKEY); }catch(e){} };
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const bioAvailable = async () => { try{ return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }catch(e){ return false; } };
async function bioRegister(){
  const cred = await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)), rp:{name:'Tappio', id:location.hostname},
    user:{id:crypto.getRandomValues(new Uint8Array(16)), name:'tapcard-user', displayName:'Tappio'}, pubKeyCredParams:[{type:'public-key', alg:-7},{type:'public-key', alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform', userVerification:'required', residentKey:'discouraged'}, timeout:60000}});
  return b64u(cred.rawId);
}
async function bioCheck(id){
  await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)), allowCredentials:[{type:'public-key', id:ub64(id)}], userVerification:'required', timeout:60000}});
  return true;
}
let unlocked = false, hiddenAt = 0, fails = 0, waitUntil = 0;
function showLock(){
  const L = getLock(); if(!L || unlocked) return;
  let pin = '';
  const el = $('lock'); el.hidden = false; $('nav').hidden = true;
  el.innerHTML = '<div class="in"><img class="logo-img" src="logo-mark.svg" alt="" width="64" height="64"><h2>Tappio is locked</h2><div class="dots" id="ldots">'+'<i></i>'.repeat(L.len)+'</div><div class="err" id="lerr"></div>' +
    '<div class="pad">'+[1,2,3,4,5,6,7,8,9].map(n => '<button type="button" data-k="'+n+'">'+n+'</button>').join('')+'<span></span><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="Delete">⌫</button></div>' +
    (L.bio ? '<button type="button" class="bio" id="lbio">Use Face ID / fingerprint</button>' : '') + '</div>';
  const dots = () => $('ldots').querySelectorAll('i').forEach((d,i) => d.classList.toggle('f', i < pin.length));
  const ok = () => { unlocked = true; fails = 0; el.hidden = true; $('nav').hidden = !$('v-view').hidden; navigator.vibrate?.(20); };
  el.querySelector('.pad').onclick = async e => {
    const b = e.target.closest('[data-k]'); if(!b) return;
    if(Date.now() < waitUntil){ $('lerr').textContent = 'Too many tries. Wait ' + Math.ceil((waitUntil - Date.now())/1000) + 's.'; return; }
    if(b.dataset.k === 'del'){ pin = pin.slice(0,-1); dots(); return; }
    if(pin.length >= L.len) return;
    pin += b.dataset.k; dots();
    if(pin.length === L.len){
      if(await sha(L.salt + pin) === L.hash) ok();
      else { fails++; pin = ''; const d = $('ldots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); dots(); navigator.vibrate?.([40,40,40]);
        if(fails >= 5){ waitUntil = Date.now() + 30000; fails = 0; $('lerr').textContent = 'Too many tries. Wait 30s.'; } else $('lerr').textContent = 'Wrong PIN'; }
    }
  };
  if(L.bio){ const go = async () => { try{ if(await bioCheck(L.bio)) ok(); }catch(e){ $('lerr').textContent = 'Use your PIN'; } }; $('lbio').onclick = go; go(); }
}
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if(getLock() && hiddenAt && Date.now() - hiddenAt > 60000 && $('v-view').hidden){ unlocked = false; showLock(); }
});
async function openAppLock(){
  const L = getLock(), canBio = await bioAvailable();
  if(!L){
    openDlg('<h3>App lock</h3><p class="hint">Ask for a PIN, or Face ID / fingerprint, whenever Tappio opens. People you share your card with are never asked. This keeps others out of the app on your phone; it doesn\'t encrypt your data.</p>' +
      '<form id="lf" style="margin-top:14px"><div class="two"><label>New PIN (4–6 digits)<input id="l1" type="password" inputmode="numeric" pattern="[0-9]{4,6}" autocomplete="new-password" required></label><label>Repeat PIN<input id="l2" type="password" inputmode="numeric" pattern="[0-9]{4,6}" autocomplete="new-password" required></label></div>' +
      (canBio ? '<label class="sw2"><input type="checkbox" id="lbioc" checked> Also unlock with Face ID / fingerprint</label>' : '') +
      '<div class="acts"><button class="pri" type="submit">Turn on app lock</button></div></form><div class="msg" id="lmsg"></div>');
    $('lf').onsubmit = async e => {
      e.preventDefault(); const a = $('l1').value, b = $('l2').value;
      if(!/^\d{4,6}$/.test(a)){ msg('lmsg','Use 4 to 6 digits.', true); return; }
      if(a !== b){ msg('lmsg','The PINs don\'t match.', true); return; }
      const salt = hex(crypto.getRandomValues(new Uint8Array(16))), v = {salt, hash: await sha(salt + a), len:a.length, bio:''};
      if(canBio && $('lbioc')?.checked){ try{ v.bio = await bioRegister(); }catch(err){ msg('lmsg','Face ID / fingerprint wasn\'t set up. PIN lock is on.', true); } }
      setLock(v); unlocked = true; if(!$('lmsg').classList.contains('bad')) dlg.close();
    };
  } else {
    openDlg('<h3>App lock is on</h3><p class="hint">'+(L.bio ? 'PIN and Face ID / fingerprint.' : 'PIN only.')+'</p><form id="lf2" style="margin-top:14px"><label>Current PIN<input id="l0" type="password" inputmode="numeric" autocomplete="current-password" required></label><div class="acts"><button class="sec" type="submit" data-do="off">Turn off app lock</button><button class="sec" type="submit" data-do="change">Change PIN</button></div></form><div class="msg" id="lmsg"></div>');
    let act = 'off'; $('lf2').querySelectorAll('[data-do]').forEach(b => b.onclick = () => act = b.dataset.do);
    $('lf2').onsubmit = async e => { e.preventDefault(); if(await sha(L.salt + $('l0').value) !== L.hash){ msg('lmsg','Wrong PIN.', true); return; } setLock(null); if(act === 'change') openAppLock(); else { dlg.close(); } };
  }
}

// ---------- exports ----------
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s; };
function exportCsv(){
  if(!S.contacts.length){ msg('listmsg','No contacts to export yet.', true); return; }
  const head = ['Name','Job title','Company','Phone','Email','Website','LinkedIn','Where met','Note','Saved','Follow up'];
  const rows = S.contacts.map(c => [c.name,c.title,c.org,c.tel,c.email,c.url,c.li,c.event,c.note,new Date(c.at).toLocaleString(),c.remindAt ? new Date(c.remindAt).toLocaleDateString() : '']);
  download('Tappio_contacts.csv', '\ufeff' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
}


// ---------- side menu ----------
const wide = () => matchMedia('(min-width: 900px)').matches;
function openSide(){ if(wide()) return; $('side').classList.add('open'); $('scrim').hidden = false; $('menu').setAttribute('aria-expanded','true'); document.body.style.overflow = 'hidden'; }
function closeSide(){ $('side').classList.remove('open'); $('scrim').hidden = true; $('menu').setAttribute('aria-expanded','false'); document.body.style.overflow = ''; }
$('menu').addEventListener('click', openSide);
$('menux').addEventListener('click', closeSide);
$('scrim').addEventListener('click', closeSide);
document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('side').classList.contains('open')) closeSide(); });
let sx = 0; $('side').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, {passive:true});
$('side').addEventListener('touchend', e => { if(sx - e.changedTouches[0].clientX > 60) closeSide(); }, {passive:true});

// ---------- wiring: my card ----------
load();
for(const f of FORM){ const el = $('p-'+f); el.addEventListener('input', () => { card()[f] = el.value; if(f === 'label') renderCards(); else renderCard(); save(); }); }
$('cards').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.add){ S.cards.push({id:uid(), label:'Card '+(S.cards.length+1), t:card().t}); S.active = S.cards.length - 1; save(); renderMine(); $('p-label').focus(); $('p-label').select(); return; }
  S.active = +b.dataset.i; save(); $('flip').classList.remove('on'); $('fliplabel').textContent = 'Show my QR'; renderMine(); pop($('flip'));
});
let delArm = 0;
$('delcard').addEventListener('click', () => {
  if(Date.now() - delArm > 3000){ delArm = Date.now(); $('delcard').textContent = 'Tap again to delete "'+(card().label || 'this card')+'"'; setTimeout(() => $('delcard').textContent = 'Delete this card', 3000); return; }
  S.cards.splice(S.active, 1); S.active = 0; save(); renderMine(); $('delcard').textContent = 'Delete this card';
});
$('themes').addEventListener('click', e => { const b = e.target.closest('.sw'); if(!b) return; card().t = b.dataset.theme; if(b.dataset.theme === 'custom'){ card().c1 = $('b-c1').value; card().c2 = $('b-c2').value; } save(); renderThemes(); renderCard(); pop($('flip')); navigator.vibrate?.(8); });

const flip = $('flip');
const doFlip = () => { if(!hasProfile()){ msg('cardmsg','Add your name first to get your QR code.', true); return; } const on = flip.classList.toggle('on'); $('fliplabel').textContent = on ? 'Show my card' : 'Show my QR'; navigator.vibrate?.(12); };
flip.addEventListener('click', doFlip);
flip.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); doFlip(); } });
$('flipbtn').addEventListener('click', doFlip);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
flip.addEventListener('pointermove', e => {
  if(still) return;
  const r = flip.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  flip.classList.add('tilting');
  flip.style.setProperty('--ry', ((x - .5) * 16).toFixed(1) + 'deg'); flip.style.setProperty('--rx', ((.5 - y) * 12).toFixed(1) + 'deg');
  flip.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); flip.style.setProperty('--my', (y * 100).toFixed(0) + '%');
});
const untilt = () => { flip.classList.remove('tilting'); flip.style.setProperty('--rx','0deg'); flip.style.setProperty('--ry','0deg'); };
for(const ev of ['pointerleave','pointerup','pointercancel']) flip.addEventListener(ev, untilt);

$('share').addEventListener('click', async () => {
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  const url = cardLink(card());
  try{
    if(navigator.share){ await navigator.share({title:(card().name||'My')+' — visiting card', url}); return; }
    await navigator.clipboard.writeText(url); msg('cardmsg','Link copied. Paste it in WhatsApp, email or LinkedIn.');
  }catch(e){ if(e.name !== 'AbortError') msg('cardmsg', url); }
});
$('mysave').addEventListener('click', () => { if(hasProfile()) saveVcf(card()); else msg('cardmsg','Add your name first.', true); });
$('t-sig').addEventListener('click', openSignature);
$('t-bg').addEventListener('click', openBackground);
$('t-wallet').addEventListener('click', openWallet);
$('t-booth').addEventListener('click', openBooth);
$('t-backup').addEventListener('click', openBackup);
$('vlangs').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.vlang = b.dataset.l; $('vlangs').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); paint($('vcard'), S.viewing, S.vlang); pop($('vcard')); });
$('t-lock').addEventListener('click', openLock);
$('t-applock').addEventListener('click', openAppLock);
$('t-pro').addEventListener('click', openPro);
$('meetcta').addEventListener('click', () => { stopCam(); openMeetingMode(null); });
$('navmeet').addEventListener('click', () => { stopCam(); closeSide(); openMeetingMode(null); });
for(const id of ['b-c1','b-c2']) $(id).addEventListener('input', () => { card().t = 'custom'; card().c1 = $('b-c1').value; card().c2 = $('b-c2').value; save(); renderCard(); applyTheme($('swc'), card()); });
$('logo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  try{ const img = await loadImg(f), m = 160, sc = Math.min(1, m / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width*sc); cv.height = Math.round(img.height*sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    card().logo = cv.toDataURL('image/png'); save(); renderThemes(); renderCard(); pop($('flip'));
  }catch(err){ msg('cardmsg','Couldn\'t read that image.', true); }
});
$('logodel').addEventListener('click', () => { delete card().logo; save(); renderThemes(); renderCard(); });

// ---------- wiring: recipient ----------
$('v-save').addEventListener('click', () => { saveVcf(S.viewing); msg('viewmsg','Opening your phone\'s contacts…'); });
$('v-keep').addEventListener('click', () => {
  const p = S.viewing; if(!p) return;
  if(S.contacts.some(c => c.name === p.name && c.email === p.email && c.tel === p.tel)){ msg('viewmsg','Already in your Tappio contacts.'); return; }
  const kc = {...p, event: S.event.on ? S.event.name : '', note:'', stage:'New', at:Date.now(), id:uid()};
  S.contacts.unshift(kc); save(); autoHook(kc); window.fx?.burst();
  msg('viewmsg','Saved. Find it under Contacts in your Tappio.');
});
$('v-own').addEventListener('click', () => { history.replaceState(null, '', base()); route(); });
function backMessage(){
  const v = id => $(id).value.trim(), me = S.cards.find(hasProfile);
  if(!v('b-name')){ msg('bfmsg','Add your name first.', true); return null; }
  const first = (S.viewing.name || '').split(' ')[0];
  return ['Hi' + (first ? ' ' + first : '') + ', we just met. Here are my details:', '', v('b-name'), v('b-org'), v('b-tel'), v('b-email'), v('b-msg') && '\n' + v('b-msg'), me ? '\nMy digital card: ' + cardLink(me) : ''].filter(x => x !== '' && x != null).join('\n');
}
$('b-wa').addEventListener('click', () => { const m = backMessage(); if(m) location.href = 'https://wa.me/' + waNum(S.viewing) + '?text=' + encodeURIComponent(m); });
$('b-mail').addEventListener('click', () => { const m = backMessage(); if(m) location.href = 'mailto:' + S.viewing.email + '?subject=' + encodeURIComponent('Nice to meet you — ' + $('b-name').value.trim()) + '&body=' + encodeURIComponent(m); });

// ---------- wiring: scan ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if(!b || b.closest('dialog')) return;
  if(b.dataset.v === 'scan'){ if(!$('v-scan').hidden && stream){ stopCam(); return; } show('scan'); startCam(); }
  else show(b.dataset.v);
});
$('cam').addEventListener('click', () => stream ? stopCam() : startCam());
$('shot').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return; stopCam(); msg('scanmsg','Reading photo…');
  try{ const img = await loadImg(f); const r = decode(img, img.width, img.height); if(!r) msg('scanmsg','No QR code found. Try a closer, sharper photo — or use "Scan paper card".', true); else handleCode(r.data); }
  catch(_){ msg('scanmsg','Couldn\'t open that image.', true); }
});
$('paper').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return; stopCam();
  try{
    const img = await loadImg(f);
    const qr = decode(img, img.width, img.height);   // a printed card may carry a QR code too
    if(qr && handleCode(qr.data)) return;
    const p = parseCardText(await ocr(img));
    if(!p.name && !p.email && !p.tel){ msg('scanmsg','Couldn\'t read that card. Try a flat, well-lit photo, filling the frame.', true); return; }
    openFound(p, true); msg('scanmsg','Card read. Check the details, then save.');
  }catch(err){ msg('scanmsg','The card reader couldn\'t start: ' + (err && err.message || err), true); }
});
for(const f of ['name','title','org','tel','email','url']) $('f-'+f).addEventListener('input', refreshFound);
const resetVoiceRate = () => { S.pendingVoice = null; S.pendingVoiceText = ''; S.pendingRate = ''; voicePreview($('s-voice'), null); const rb = $('s-voice').querySelector('[data-rec]'); rb.textContent = 'Record voice note'; rb.classList.remove('on'); $('s-rate').querySelectorAll('[data-r]').forEach(o => o.setAttribute('aria-pressed','false')); };
$('s-rate').addEventListener('click', e => { const x = e.target.closest('[data-r]'); if(!x) return; S.pendingRate = S.pendingRate === x.dataset.r ? '' : x.dataset.r; $('s-rate').querySelectorAll('[data-r]').forEach(o => o.setAttribute('aria-pressed', o.dataset.r === S.pendingRate)); navigator.vibrate?.(8); });
$('s-voice').querySelector('[data-rec]').addEventListener('click', e => toggleRecord(e.currentTarget, (bl, tx) => { S.pendingVoice = bl; S.pendingVoiceText = tx; voicePreview($('s-voice'), bl); }));
$('discard').addEventListener('click', () => { S.pending = null; $('found').hidden = true; $('sf').reset(); resetVoiceRate(); msg('scanmsg',''); });
$('sf').addEventListener('submit', e => {
  e.preventDefault(); if(!S.pending) return; refreshFound();
  const c = {...S.pending, event:$('s-event').value.trim(), note:$('s-note').value.trim(), rating:S.pendingRate, stage:'New', at:Date.now(), id:uid()};
  const days = $('s-rem').value;
  if(S.pendingVoice){ c.voice = true; c.voiceText = S.pendingVoiceText || ''; vSet(c.id, S.pendingVoice).catch(() => { c.voice = false; save(); }); }
  S.contacts.unshift(c); save(); autoHook(c); window.fx?.burst();
  if(days) setReminder(c, days);
  S.pending = null; $('sf').reset(); resetVoiceRate(); $('found').hidden = true;
  msg('scanmsg', days ? 'Saved. Add the reminder to your calendar when it opens.' : 'Saved to contacts.'); renderList(); renderEvbar();
});

// ---------- wiring: contacts ----------
$('q').addEventListener('input', renderList);
$('filters').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.filter = b.dataset.f; renderList(); });
$('list').addEventListener('click', e => {
  const rb = e.target.closest('.rate [data-r]');
  if(rb){ const c = S.contacts.find(k => k.id === rb.parentElement.dataset.id); if(c){ c.rating = c.rating === rb.dataset.r ? '' : rb.dataset.r; save(); renderList(); navigator.vibrate?.(8); } return; }
  const b = e.target.closest('button[data-a]'); if(!b) return;
  const c = S.contacts.find(k => k.id === b.dataset.id); if(!c) return;
  const a = b.dataset.a;
  if(a === 'play') playVoice(c);
  if(a === 'notes') openNotes(c);
  if(a === 'meet') openMeeting(c);
  if(a === 'vcf') saveVcf(c);
  if(a === 'fu') openFollowUp(c);
  if(a === 'rem'){
    openDlg('<h3>Follow up with '+esc(c.name || 'contact')+'</h3><p class="hint">Adds a 9:00 am reminder to your phone calendar.</p><div class="acts">' +
      [['1','Tomorrow'],['3','In 3 days'],['7','Next week'],['14','In 2 weeks']].map(([d,l]) => '<button class="sec" data-days="'+d+'">'+l+'</button>').join('') + '</div>');
    $('dlgbody').querySelectorAll('[data-days]').forEach(x => x.onclick = () => { setReminder(c, x.dataset.days); dlg.close(); renderList(); });
  }
  if(a === 'edit'){
    openDlg('<h3>'+esc(c.name || 'Contact')+'</h3><div class="acts" style="margin-top:12px"><button class="pri" type="button" id="e-meet">Start instant meeting</button><button class="sec" type="button" id="e-notes">Notes &amp; summaries</button><button class="sec" type="button" id="e-vcf">Save to phone contacts</button></div><form id="ef" style="margin-top:14px"><div class="two"><label>Name<input id="e-name"></label><label>Job title<input id="e-title"></label></div><label>Company<input id="e-org"></label><div class="two"><label>Phone<input id="e-tel" type="tel"></label><label>Email<input id="e-email" type="email"></label></div><label>Where you met<input id="e-event" list="events"></label>' +
      '<div class="two"><div><span class="lbl">Lead rating</span><div class="rate" id="e-rate">'+Object.entries(RATE).map(([k,[l]]) => '<button type="button" data-r="'+k+'" aria-pressed="'+(c.rating===k)+'">'+l+'</button>').join('')+'</div></div><label>Stage<select id="e-stage">'+STAGES.map(st => '<option'+(stageOf(c)===st ? ' selected' : '')+'>'+st+'</option>').join('')+'</select></label></div>' +
      '<label>Note<textarea id="e-note" rows="3"></textarea></label><div><span class="lbl">Voice note</span><div class="voice" id="e-voice"><button type="button" class="sec rec" data-rec>'+(c.voice ? 'Re-record' : 'Record voice note')+'</button>'+(c.voice ? '<button type="button" class="sec play" id="e-vdel">Delete voice note</button>' : '')+'</div></div>' +
      '<div class="acts"><button class="pri" type="submit">Save</button><button class="sec" type="button" id="e-del">Delete contact</button></div></form>');
    let eRate = c.rating || '', eVoice = null, eVoiceText = '', eVdel = false;
    $('e-vcf').onclick = () => saveVcf(c);
    $('e-meet').onclick = () => { dlg.close(); openMeetingMode(c); };
    $('e-notes').onclick = () => openNotes(c);
    $('e-rate').onclick = ev => { const x = ev.target.closest('[data-r]'); if(!x) return; eRate = eRate === x.dataset.r ? '' : x.dataset.r; $('e-rate').querySelectorAll('[data-r]').forEach(o => o.setAttribute('aria-pressed', o.dataset.r === eRate)); };
    if(c.voice) vGet(c.id).then(bl => voicePreview($('e-voice'), bl)).catch(() => {});
    $('e-voice').querySelector('[data-rec]').onclick = ev => toggleRecord(ev.currentTarget, (bl, tx) => { eVoice = bl; eVoiceText = tx; eVdel = false; voicePreview($('e-voice'), bl); });
    if($('e-vdel')) $('e-vdel').onclick = () => { eVdel = true; eVoice = null; voicePreview($('e-voice'), null); $('e-vdel').remove(); };
    for(const f of ['name','title','org','tel','email','event','note']) $('e-'+f).value = c[f] || '';
    $('ef').onsubmit = async ev => { ev.preventDefault(); for(const f of ['name','title','org','tel','email','event','note']) c[f] = $('e-'+f).value.trim();
      c.rating = eRate; if(c.stage !== $('e-stage').value){ c.stage = $('e-stage').value; c.stageAt = Date.now(); }
      try{ if(eVoice){ await vSet(c.id, eVoice); c.voice = true; c.voiceText = eVoiceText || ''; } else if(eVdel){ await vDel(c.id); c.voice = false; c.voiceText = ''; } }catch(err){}
      save(); dlg.close(); renderList(); };
    let armed = 0;
    $('e-del').onclick = () => { if(Date.now() - armed > 3000){ armed = Date.now(); $('e-del').textContent = 'Tap again to delete'; return; } S.contacts = S.contacts.filter(k => k !== c); if(c.voice) vDel(c.id).catch(() => {}); save(); dlg.close(); renderList(); };
  }
});
$('crm').addEventListener('click', openCrm);
$('fl-stage').innerHTML = '<option value="">All stages</option>' + STAGES.map(st => '<option>'+st+'</option>').join('');
$('fl-rate').addEventListener('change', e => { S.rf = e.target.value; renderList(); });
$('fl-stage').addEventListener('change', e => { S.sf = e.target.value; renderList(); });
$('pipe').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if(!b) return; S.sf = S.sf === b.dataset.st ? '' : b.dataset.st; $('fl-stage').value = S.sf; renderList(); });
$('list').addEventListener('change', e => {
  const sel = e.target.closest('[data-stage]'); if(!sel) return;
  const c = S.contacts.find(k => k.id === sel.dataset.stage); if(!c) return;
  c.stage = sel.value; c.stageAt = Date.now(); save(); renderList();
});


// ---------- appearance: auto / light / dark ----------
function setMode(m){
  try{ localStorage.setItem('tapcard-mode', m); }catch(e){}
  if(m === 'light' || m === 'dark') document.documentElement.dataset.theme = m; else delete document.documentElement.dataset.theme;
  $('mode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
}
$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if(b) setMode(b.dataset.m); });
setMode((() => { try{ return localStorage.getItem('tapcard-mode') || 'auto'; }catch(e){ return 'auto'; } })());

// ---------- splash ----------
(() => {
  const sp = $('splash'); if(!sp || document.documentElement.classList.contains('nosplash')) { sp?.remove(); return; }
  try{ sessionStorage.setItem('tappio-splash','1'); }catch(e){}
  const done = () => { sp.classList.add('out'); setTimeout(() => sp.remove(), 600); };
  const t = setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 2100);
  sp.addEventListener('click', () => { clearTimeout(t); done(); });
})();
// ---------- start ----------
renderMine(); renderList(); route();
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => { if(e.key !== KEY) return; try{ const d = JSON.parse(e.newValue || '{}'); if(d.contacts) S.contacts = d.contacts; renderList(); }catch(_){} });
window.addEventListener('load', renderCard);
if('serviceWorker' in navigator && location.protocol === 'https:'){
  const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if(hadSW && !reloaded && $('meet').hidden){ reloaded = true; location.reload(); } });   // show a new version straight away
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(r => r.update()).catch(() => {});
}

// test hook for the paper-card parser
window.__tapcard = { parseCardText };
}
