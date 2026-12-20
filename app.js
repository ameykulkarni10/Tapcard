// TapCard — serverless digital visiting card. All data lives on the phone and inside the card link.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'tapcard';

// Fields carried in a card link (short keys keep the QR small)
const F = ['name','title','org','tel','wa','email','url','adr','li','ig','x','bio','t','na','ta','oa'];
const FORM = ['label','name','title','org','tel','wa','email','url','adr','li','ig','x','bio','na','ta','oa'];

// [id, label, gradient start, gradient end, text, subtext, brand colour]
const THEMES = [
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
const theme = p => THEMES.some(t => t[0] === p.t) ? p.t : 'navy';
const themeOf = p => THEMES.find(t => t[0] === theme(p));

const DEFAULT_TPL = [
  {id:'t1', name:'Nice to meet you', text:'Hi {first}, it was great meeting you{at_event}. Here is my digital card so you have my details:\n{mycard}\n\nBest regards,\n{myname}'},
  {id:'t2', name:'Set up a call', text:'Hi {first}, thanks again for the chat{at_event}. Would you have 20 minutes next week for a quick call to continue our discussion?\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t3', name:'Send details', text:'Hi {first}, as promised, here are more details on what we discussed{at_event}. Happy to answer any questions.\n\nBest regards,\n{myname}\n{mycard}'},
  {id:'t4', name:'عربي', text:'مرحباً {first}، سعدت بلقائك{at_event_ar}. هذه بطاقتي الرقمية:\n{mycard}\n\nمع أطيب التحيات،\n{myname}'},
];
let S = {cards:[], active:0, contacts:[], pending:null, viewing:null, filter:'', event:{name:'', on:false}, templates:DEFAULT_TPL, vlang:'en'};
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
    }
  }catch(e){}
  if(!S.cards.length) S.cards = [{id:uid(), label:'Work'}];
  if(S.active >= S.cards.length) S.active = 0;
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify({cards:S.cards, active:S.active, contacts:S.contacts, event:S.event, templates:S.templates})); }catch(e){} }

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
  return '<div class="hd"><span class="mono">'+esc(initials(p.name))+'</span>'+(org ? '<span class="chip">'+esc(org)+'</span>' : '')+'</div>' +
    '<div><h2>'+esc(name || (ar ? 'الاسم' : 'Your name'))+'</h2>' + (!ar && p.na ? '<div class="ar">'+esc(p.na)+'</div>' : '') +
    '<div class="role">'+esc(title || (org ? '' : 'Job title · Company'))+'</div><ul>'+rows+'</ul></div>';
}
function paint(el, p, lang){ el.dataset.t = theme(p); el.dir = lang === 'ar' && hasAr(p) ? 'rtl' : 'ltr'; el.innerHTML = cardHtml(p, lang); }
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
  $('themes').innerHTML = THEMES.map(([id,label]) => '<button type="button" class="sw" data-theme="'+id+'" aria-pressed="'+(id===cur)+'"><span class="card" data-t="'+id+'"></span>'+label+'</button>').join('');
}
function renderCard(){
  const p = card(), t = theme(p);
  $('back').dataset.t = t;
  paint($('preview'), p);
  if(hasProfile()) $('qrbox').innerHTML = qrSvg(cardLink(p));
  else { $('flip').classList.remove('on'); $('fliplabel').textContent = 'Show my QR'; }
}
function renderMine(){ renderCards(); fillForm(); renderThemes(); renderCard(); }

function contactMatches(c, q){ return (!q || [c.name,c.org,c.title,c.event,c.note,c.email].join(' ').toLowerCase().includes(q)) && (!S.filter || c.event === S.filter); }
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
    '<div class="c">'+[['tel',c.tel],['email',c.email]].filter(r => r[1]).map(([k,v]) => linkify(v,k)).join('<br>')+'</div>' +
    (c.note ? '<div class="n">'+esc(c.note)+'</div>' : '') +
    (c.followedAt ? '<div class="done">✓ Followed up '+esc(fmtDate(c.followedAt))+'</div>' : c.remindAt ? '<div class="rem">Follow up '+esc(fmtDate(c.remindAt))+'</div>' : '') +
    '<div class="r">Saved '+esc(fmtDate(c.at))+'</div>' +
    '<div class="acts"><button class="sec" data-a="vcf" data-id="'+esc(c.id)+'">Save to phone</button><button class="sec" data-a="rem" data-id="'+esc(c.id)+'">Remind me</button><button class="sec" data-a="edit" data-id="'+esc(c.id)+'">Edit</button>'+'<button class="pri" data-a="fu" data-id="'+esc(c.id)+'">Follow up</button></div></div>'
  ).join('') : '<div class="empty">'+(S.contacts.length ? 'No contacts match.' : 'No contacts yet. Tap the Scan button to add someone.')+'</div>';
}

function show(v){
  stopCam();
  const viewing = v === 'view';
  $('nav').hidden = viewing;
  $('tagline').textContent = viewing ? 'Digital visiting card' : 'Share your card by QR or NFC';
  for(const b of document.querySelectorAll('#nav button')) b.setAttribute('aria-selected', b.dataset.v === v);
  for(const s of ['view','card','scan','list']) $('v-'+s).hidden = s !== v;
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
  } else show('card');
}

// ---------- scanning (QR) ----------
let stream = null, raf = 0;
function openFound(p, editable){
  navigator.vibrate?.([30,40,30]);
  S.pending = p;
  for(const f of ['name','title','org','tel','email','url']) $('f-'+f).value = p[f] || '';
  $('fedit').open = !!editable;
  if(S.event.on && S.event.name) $('s-event').value = S.event.name;
  refreshFound(); pop($('fcard')); $('found').hidden = false;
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
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TapCard//EN','BEGIN:VEVENT','UID:'+uid()+'@tapcard','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),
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
  try{ await document.fonts.load('400 64px "Libre Baskerville"'); await document.fonts.load('500 34px Barlow'); }catch(e){}
  const font = (w, s) => w + ' ' + s + 'px ' + (w >= 700 ? '"Libre Baskerville", Georgia, serif' : 'Barlow, Arial, sans-serif');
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
  $('bgdl').onclick = () => cv.toBlob(b => download('TapCard_background_'+safeName(p.name)+'.png', b), 'image/png');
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
  apple: ['Download your QR image below (it saves to Photos or Files).', 'Install the free <b>Pass2U Wallet</b> app from the App Store.', 'Tap <b>+</b>, choose to read the barcode <b>from a photo</b>, and pick your QR image.', 'Type your name as the card title, choose a colour, then tap <b>Add to Apple Wallet</b>.', 'Open Wallet and show the pass. People scan it to get your TapCard.'],
  google: ['Download your QR image below.', 'Open <b>Google Wallet</b> → <b>Add to Wallet</b> → <b>Everything else</b> → <b>Photo</b>, and pick your QR image. (If that option isn\'t shown in your country, use the free <b>Pass2U Wallet</b> app from Google Play instead.)', 'Name it "My visiting card" and save.', 'Open Wallet and show the pass. People scan it to get your TapCard.'],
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
  $('wdl').onclick = () => cv.toBlob(b => download('TapCard_QR_'+safeName(p.name)+'.png', b), 'image/png');
}
async function drawLock(p){
  const [, , c1, c2, ink, sub] = themeOf(p), W = 1179, H = 2556;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, W*0.4, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W*0.9, H*0.05, 0, W*0.9, H*0.05, W*1.1); r.addColorStop(0, '#ffffff26'); r.addColorStop(1, '#ffffff00'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  try{ await document.fonts.load('400 76px "Libre Baskerville"'); await document.fonts.load('500 44px Barlow'); }catch(e){}
  const font = (w, s) => w + ' ' + s + 'px ' + (w >= 700 ? '"Libre Baskerville", Georgia, serif' : 'Barlow, Arial, sans-serif');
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
  $('lkdl').onclick = () => cv.toBlob(b => download('TapCard_lockscreen_'+safeName(p.name)+'.png', b), 'image/png');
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
  $('stats').innerHTML = S.contacts.length ? tile(S.contacts.length,'Contacts') + tile(S.contacts.filter(c => c.at >= t0).length,'Met today') + tile(S.contacts.filter(c => c.at >= w0).length,'This week') + tile(due,'Follow-ups due', due ? 'due' : '') : '';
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
  $('bk-save').onclick = () => {
    const d = new Date(), stamp = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    download('TapCard_backup_' + stamp + '.json', JSON.stringify({app:'TapCard', version:1, exported:d.toISOString(), cards:S.cards, active:S.active, contacts:S.contacts, templates:S.templates, event:S.event}, null, 1), 'application/json');
    msg('bkmsg','Backup downloaded. Keep it somewhere safe.');
  };
  $('bk-load').onclick = () => $('restore').click();
}
$('restore').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  try{
    const d = JSON.parse(await f.text());
    if(d.app !== 'TapCard' || !Array.isArray(d.contacts) || !Array.isArray(d.cards)) throw new Error('not a TapCard backup');
    const ids = new Set(S.contacts.map(c => c.id)), cids = new Set(S.cards.map(c => c.id));
    const newContacts = d.contacts.filter(c => c && c.id && !ids.has(c.id));
    const blank = S.cards.length === 1 && !hasProfile(S.cards[0]);
    const newCards = d.cards.filter(c => c && c.id && !cids.has(c.id));
    if(blank && newCards.length){ S.cards = newCards; S.active = Math.min(d.active || 0, newCards.length - 1); } else S.cards.push(...newCards);
    S.contacts = [...newContacts, ...S.contacts].sort((a,b) => (b.at || 0) - (a.at || 0));
    if(Array.isArray(d.templates)){ const tids = new Set(S.templates.map(t => t.id)); S.templates.push(...d.templates.filter(t => t && t.id && !tids.has(t.id))); }
    save(); renderMine(); renderList();
    msg('bkmsg', 'Restored ' + newCards.length + ' card' + (newCards.length === 1 ? '' : 's') + ' and ' + newContacts.length + ' contact' + (newContacts.length === 1 ? '' : 's') + '. Nothing was overwritten.');
  }catch(err){ msg('bkmsg','That file isn\'t a TapCard backup.', true); }
});

// ---------- exports ----------
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s; };
function exportCsv(){
  if(!S.contacts.length){ msg('listmsg','No contacts to export yet.', true); return; }
  const head = ['Name','Job title','Company','Phone','Email','Website','LinkedIn','Where met','Note','Saved','Follow up'];
  const rows = S.contacts.map(c => [c.name,c.title,c.org,c.tel,c.email,c.url,c.li,c.event,c.note,new Date(c.at).toLocaleString(),c.remindAt ? new Date(c.remindAt).toLocaleDateString() : '']);
  download('TapCard_contacts.csv', '\ufeff' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
}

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
$('themes').addEventListener('click', e => { const b = e.target.closest('.sw'); if(!b) return; card().t = b.dataset.theme; save(); renderThemes(); renderCard(); pop($('flip')); navigator.vibrate?.(8); });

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
$('nfc').addEventListener('click', async () => {
  if(!hasProfile()){ msg('cardmsg','Add your name first.', true); return; }
  if(!('NDEFReader' in window)){ msg('cardmsg','Writing NFC needs Chrome on Android. On iPhone, copy your link and write it to the card with a free NFC app (e.g. NFC Tools) once. After that, any phone can tap it.', true); return; }
  try{
    msg('cardmsg','Hold a blank NFC card or sticker to the back of your phone…');
    await new NDEFReader().write({records:[{recordType:'url', data:cardLink(card())}]});
    msg('cardmsg','Done. Any phone that taps this card opens your TapCard.');
  }catch(e){ msg('cardmsg','NFC write failed or was cancelled: '+e.message, true); }
});
$('mysave').addEventListener('click', () => { if(hasProfile()) saveVcf(card()); else msg('cardmsg','Add your name first.', true); });
$('t-sig').addEventListener('click', openSignature);
$('t-bg').addEventListener('click', openBackground);
$('t-wallet').addEventListener('click', openWallet);
$('t-booth').addEventListener('click', openBooth);
$('t-backup').addEventListener('click', openBackup);
$('vlangs').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.vlang = b.dataset.l; $('vlangs').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); paint($('vcard'), S.viewing, S.vlang); pop($('vcard')); });
$('t-lock').addEventListener('click', openLock);

// ---------- wiring: recipient ----------
$('v-save').addEventListener('click', () => { saveVcf(S.viewing); msg('viewmsg','Opening your phone\'s contacts…'); });
$('v-keep').addEventListener('click', () => {
  const p = S.viewing; if(!p) return;
  if(S.contacts.some(c => c.name === p.name && c.email === p.email && c.tel === p.tel)){ msg('viewmsg','Already in your TapCard contacts.'); return; }
  S.contacts.unshift({...p, event: S.event.on ? S.event.name : '', note:'', at:Date.now(), id:uid()}); save();
  msg('viewmsg','Saved. Find it under Contacts in your TapCard.');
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
document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => {
  if(b.dataset.v === 'scan'){ if(!$('v-scan').hidden && stream){ stopCam(); return; } show('scan'); startCam(); }
  else show(b.dataset.v);
}));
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
$('discard').addEventListener('click', () => { S.pending = null; $('found').hidden = true; $('sf').reset(); msg('scanmsg',''); });
$('sf').addEventListener('submit', e => {
  e.preventDefault(); if(!S.pending) return; refreshFound();
  const c = {...S.pending, event:$('s-event').value.trim(), note:$('s-note').value.trim(), at:Date.now(), id:uid()};
  const days = $('s-rem').value;
  S.contacts.unshift(c); save();
  if(days) setReminder(c, days);
  S.pending = null; $('sf').reset(); $('found').hidden = true;
  msg('scanmsg', days ? 'Saved. Add the reminder to your calendar when it opens.' : 'Saved to contacts.'); renderList(); renderEvbar();
});

// ---------- wiring: contacts ----------
$('q').addEventListener('input', renderList);
$('filters').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.filter = b.dataset.f; renderList(); });
$('list').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if(!b) return;
  const c = S.contacts.find(k => k.id === b.dataset.id); if(!c) return;
  const a = b.dataset.a;
  if(a === 'vcf') saveVcf(c);
  if(a === 'fu') openFollowUp(c);
  if(a === 'rem'){
    openDlg('<h3>Follow up with '+esc(c.name || 'contact')+'</h3><p class="hint">Adds a 9:00 am reminder to your phone calendar.</p><div class="acts">' +
      [['1','Tomorrow'],['3','In 3 days'],['7','Next week'],['14','In 2 weeks']].map(([d,l]) => '<button class="sec" data-days="'+d+'">'+l+'</button>').join('') + '</div>');
    $('dlgbody').querySelectorAll('[data-days]').forEach(x => x.onclick = () => { setReminder(c, x.dataset.days); dlg.close(); renderList(); });
  }
  if(a === 'edit'){
    openDlg('<h3>Edit contact</h3><form id="ef" style="margin-top:14px"><div class="two"><label>Name<input id="e-name"></label><label>Job title<input id="e-title"></label></div><label>Company<input id="e-org"></label><div class="two"><label>Phone<input id="e-tel" type="tel"></label><label>Email<input id="e-email" type="email"></label></div><label>Where you met<input id="e-event" list="events"></label><label>Note<textarea id="e-note" rows="3"></textarea></label><div class="acts"><button class="pri" type="submit">Save</button><button class="sec" type="button" id="e-del">Delete contact</button></div></form>');
    for(const f of ['name','title','org','tel','email','event','note']) $('e-'+f).value = c[f] || '';
    $('ef').onsubmit = ev => { ev.preventDefault(); for(const f of ['name','title','org','tel','email','event','note']) c[f] = $('e-'+f).value.trim(); save(); dlg.close(); renderList(); };
    let armed = 0;
    $('e-del').onclick = () => { if(Date.now() - armed > 3000){ armed = Date.now(); $('e-del').textContent = 'Tap again to delete'; return; } S.contacts = S.contacts.filter(k => k !== c); save(); dlg.close(); renderList(); };
  }
});
$('exportcsv').addEventListener('click', exportCsv);
$('exportall').addEventListener('click', () => {
  if(!S.contacts.length){ msg('listmsg','No contacts to export yet.', true); return; }
  download('TapCard_contacts.vcf', S.contacts.map(vcard).join('\r\n'), 'text/vcard');
});


// ---------- appearance: auto / light / dark ----------
function setMode(m){
  try{ localStorage.setItem('tapcard-mode', m); }catch(e){}
  if(m === 'light' || m === 'dark') document.documentElement.dataset.theme = m; else delete document.documentElement.dataset.theme;
  $('mode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
}
$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if(b) setMode(b.dataset.m); });
setMode((() => { try{ return localStorage.getItem('tapcard-mode') || 'auto'; }catch(e){ return 'auto'; } })());

// ---------- start ----------
renderMine(); renderList(); route();
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => { if(e.key !== KEY) return; try{ const d = JSON.parse(e.newValue || '{}'); if(d.contacts) S.contacts = d.contacts; renderList(); }catch(_){} });
window.addEventListener('load', renderCard);
if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// test hook for the paper-card parser
window.__tapcard = { parseCardText };
}
