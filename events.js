// Tappio event features: lead timeline, badge scanner, visitor kiosk, post-event report.
// Everything runs on the phone. Loaded after app.js and uses its helpers.
(() => {
const SRC = {qr:'Scanned Tappio QR', paper:'Scanned paper card', badge:'Scanned event badge', kiosk:'Signed up at the kiosk', meet:'Added after a meeting', manual:'Added'};
const fmtWhen = ts => new Date(ts).toLocaleString(undefined, {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'});
const evToday = () => S.event.on && S.event.name ? S.contacts.filter(c => c.event === S.event.name && c.at >= dayStart()).length : 0;
const toast = (t, bad) => {
  let el = document.getElementById('toast');
  if(!el){ el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = t; el.className = bad ? 'bad on' : 'on'; clearTimeout(el._t); el._t = setTimeout(() => el.className = '', 2600);
};

// =====================================================================
// 1. Lead timeline: every save() is compared with the last snapshot
// =====================================================================
const snap = c => ({rating:c.rating || '', stage:stageOf(c), note:c.note || '', event:c.event || '', voice:!!c.voice, meetings:(c.meetings || []).length,
  followedAt:c.followedAt || 0, remindAt:c.remindAt || 0, name:c.name || ''});
let SN = new Map(S.contacts.map(c => [c.id, snap(c)]));
const log = (c, k, t, at) => { (c.log = c.log || []).push({at:at || Date.now(), k, t}); if(c.log.length > 200) c.log.splice(0, c.log.length - 200); };
function track(){
  const seen = new Set();
  for(const c of S.contacts){
    seen.add(c.id);
    const n = snap(c), o = SN.get(c.id);
    if(!o){
      if(!c.log?.length){ log(c, 'add', (SRC[c.src] || 'Added') + (c.event ? ' at ' + c.event : ''), c.at); if(c.rating) log(c, 'rate', 'Rated ' + RATE[c.rating][0], c.at + 1); if(c.note) log(c, 'note', 'Note: ' + c.note.slice(0, 140), c.at + 2); if(c.voice) log(c, 'voice', 'Voice note recorded', c.at + 3); }
      SN.set(c.id, n); continue;
    }
    if(n.rating !== o.rating) log(c, 'rate', n.rating ? 'Rated ' + RATE[n.rating][0] : 'Rating cleared');
    if(n.stage !== o.stage) log(c, 'stage', 'Moved to ' + n.stage);
    if(n.note !== o.note && n.note) log(c, 'note', 'Note: ' + n.note.slice(0, 140));
    if(n.event !== o.event && n.event) log(c, 'event', 'Tagged ' + n.event);
    if(n.voice && !o.voice) log(c, 'voice', 'Voice note recorded');
    if(n.meetings > o.meetings){ const m = c.meetings[c.meetings.length - 1]; log(c, 'meet', m?.kind === 'all' ? 'Summarised all notes' : 'Meeting' + (m?.dur ? ' (' + fmtDur(m.dur) + ')' : '') + (m?.summary?.summary ? ': ' + m.summary.summary.slice(0, 120) : '')); }
    if(n.followedAt > o.followedAt) log(c, 'follow', 'Followed up');
    if(n.remindAt && n.remindAt !== o.remindAt) log(c, 'remind', 'Reminder set for ' + fmtDate(n.remindAt));
    SN.set(c.id, n);
  }
  for(const id of SN.keys()) if(!seen.has(id)) SN.delete(id);
}
const save0 = save;
save = function(){ try{ track(); }catch(e){} return save0.apply(this, arguments); };   // app.js calls save() by name, so this wraps every save
addEventListener('storage', () => setTimeout(() => { SN = new Map(S.contacts.map(c => [c.id, snap(c)])); }, 0));

// History built from the log, plus older contacts' existing fields
function history(c){
  const ev = [...(c.log || [])];
  if(!ev.some(e => e.k === 'add')) ev.push({at:c.at, k:'add', t:(SRC[c.src] || 'Added') + (c.event ? ' at ' + c.event : '')});
  if(!c.log?.length){
    if(c.note) ev.push({at:c.at + 1, k:'note', t:'Note: ' + c.note.slice(0, 140)});
    for(const m of c.meetings || []) ev.push({at:m.at, k:'meet', t:m.kind === 'all' ? 'Summarised all notes' : 'Meeting' + (m.dur ? ' (' + fmtDur(m.dur) + ')' : '')});
    if(c.followedAt) ev.push({at:c.followedAt, k:'follow', t:'Followed up'});
  }
  return ev.sort((a, b) => b.at - a.at);
}
const ICON = {add:'＋', rate:'★', stage:'→', note:'✎', event:'#', voice:'●', meet:'◉', follow:'✓', remind:'⏰', badge:'▣'};
function openTimeline(c){
  const h = history(c), next = c.remindAt && c.remindAt > Date.now() && !(c.followedAt >= (c.remindSet || 0)) ? c.remindAt : 0;
  openDlg('<h3>'+esc(c.name || 'Contact')+'</h3><p class="hint" style="margin-top:-4px">'+esc([c.title, c.org].filter(Boolean).join(' · '))+'</p>' +
    '<div class="tlsum"><span><b>'+h.length+'</b> events</span><span><b>'+(c.meetings || []).length+'</b> meetings</span><span>'+(c.rating ? '<b style="color:'+RATE[c.rating][1]+'">'+RATE[c.rating][0]+'</b>' : '<b>—</b>')+' rating</span><span><b>'+esc(stageOf(c))+'</b> stage</span></div>' +
    (next ? '<div class="tlnext">Next: follow up '+esc(fmtDate(next))+'</div>' : '') +
    '<ol class="tl">' + h.map(e => '<li data-k="'+esc(e.k)+'"><i>'+(ICON[e.k] || '•')+'</i><div><span>'+esc(e.t)+'</span><time>'+esc(fmtWhen(e.at))+'</time></div></li>').join('') + '</ol>' +
    '<form id="tlf" class="tlf"><input id="tln" placeholder="Add to history, e.g. called, sent brochure" autocomplete="off"><button class="pri" type="submit">Add</button></form>' +
    '<div class="acts"><button class="sec" type="button" id="tl-fu">Follow up</button><button class="sec" type="button" id="tl-more">Edit lead</button></div>');
  $('tlf').onsubmit = e => { e.preventDefault(); const t = $('tln').value.trim(); if(!t) return; log(c, 'note', t); save(); openTimeline(c); };
  $('tl-fu').onclick = () => openFollowUp(c);
  $('tl-more').onclick = () => { dlg.close(); document.querySelector('#list [data-a="edit"][data-id="'+CSS.escape(c.id)+'"]')?.click(); };
}
// Tap a lead's name to open its history
$('list').addEventListener('click', e => {
  const who = e.target.closest('.item .who'); if(!who) return;
  const id = who.closest('.item').querySelector('[data-id]')?.dataset.id, c = S.contacts.find(k => k.id === id);
  if(c) openTimeline(c);
});
// A "History" button on every lead card
new MutationObserver(() => {
  for(const it of document.querySelectorAll('#list .item')){
    if(it.querySelector('[data-a="hist"]')) continue;
    const id = it.querySelector('[data-id]')?.dataset.id, acts = it.querySelector(':scope > .acts'); if(!id || !acts) continue;
    const b = document.createElement('button'); b.className = 'sec'; b.type = 'button'; b.dataset.a = 'hist'; b.dataset.id = id; b.textContent = 'History';
    b.onclick = ev => { ev.stopPropagation(); const c = S.contacts.find(k => k.id === id); if(c) openTimeline(c); };
    acts.insertBefore(b, acts.children[2] || null);
    const who = it.querySelector('.who'); who.setAttribute('role', 'button'); who.tabIndex = 0;
  }
}).observe($('list'), {childList:true});

// =====================================================================
// 2. Event badge scanner (QR, Data Matrix, PDF417, Aztec, barcodes)
// =====================================================================
const BD = 'BarcodeDetector' in window;
let BDinst = null;
async function detector(){
  if(!BD) return null;
  if(BDinst) return BDinst;
  try{
    const want = ['qr_code','data_matrix','pdf417','aztec','code_128','code_39','code_93','ean_13','ean_8','itf','codabar','upc_a','upc_e'];
    const have = await BarcodeDetector.getSupportedFormats();
    const fm = want.filter(f => have.includes(f));
    return BDinst = fm.length ? new BarcodeDetector({formats:fm}) : null;
  }catch(e){ return null; }
}
const KEEP = new Set(['LLC','L.L.C','FZE','FZCO','FZ-LLC','DMCC','PJSC','PLC','LTD','INC','CO','UAE','KSA','USA','UK','CEO','CTO','CFO','COO','CMO','CIO','VP','SVP','EVP','GM','MD','HR','IT','PR','AI','IOT','B2B','B2C']);
const title = s => s && s === s.toUpperCase() && /[A-Z]/.test(s) ? s.split(/(\s+)/).map(w => KEEP.has(w.replace(/[.,]$/,'')) ? w : w.toLowerCase().replace(/(^|['-])\p{L}/gu, m => m.toUpperCase())).join('') : s;
const capName = s => s && (s === s.toLowerCase() || s === s.toUpperCase()) ? s.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, m => m.toUpperCase()) : s;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, PHONE = /^(?:\+|00)?\d[\d\s().-]{6,}\d$/;
// Turn whatever a badge holds into contact fields. Returns {p, id}: p may be empty when the badge only holds an ID.
function parseBadge(raw){
  const text = String(raw || '').trim(); let p = fromUrl(text) || parseV(text);
  if(p) return {p, id:''};
  if(/^MECARD:/i.test(text)){
    p = {}; for(const part of text.slice(7).split(/(?<!\\);/)){ const i = part.indexOf(':'); if(i < 0) continue; const k = part.slice(0, i).toUpperCase(), v = part.slice(i + 1).replace(/\\(.)/g, '$1');
      if(k === 'N') p.name = v.includes(',') ? v.split(',').reverse().join(' ').trim() : v; else if(k === 'ORG') p.org = v; else if(k === 'TEL' && !p.tel) p.tel = v; else if(k === 'EMAIL' && !p.email) p.email = v; else if(k === 'URL') p.url = v; else if(k === 'TITLE') p.title = v; }
    return {p, id:''};
  }
  const pick = (o, keys) => { for(const k of Object.keys(o)) if(keys.includes(k.toLowerCase().replace(/[^a-z]/g, ''))) { const v = o[k]; if(v != null && String(v).trim()) return String(v).trim(); } return ''; };
  const fromObj = o => {
    const first = pick(o, ['firstname','fname','first','givenname']), last = pick(o, ['lastname','lname','ln','last','surname','familyname']);
    let name = pick(o, ['name','fullname','fn','displayname','attendee','visitor']);
    if(!name || (last && !/\s/.test(name) && name !== last)) name = [name || first, last].filter(Boolean).join(' ');
    const q = {name:title(name), org:title(pick(o, ['company','org','organization','organisation','companyname','employer'])),
      title:pick(o, ['title','jobtitle','designation','position','role']), email:pick(o, ['email','emailaddress','mail']), tel:pick(o, ['phone','mobile','tel','telephone','phonenumber','mobilenumber']),
      country:pick(o, ['country','countryname'])};
    return {p:q, id:pick(o, ['id','badgeid','badge','barcode','regid','registrationid','visitorid','attendeeid','code','uid'])};
  };
  if(/^\s*\{/.test(text)){ try{ return fromObj(JSON.parse(text)); }catch(e){} }
  if(/^https?:\/\//i.test(text)){ try{ const u = new URL(text), o = Object.fromEntries(u.searchParams); const r = fromObj(o); if(r.p.name || r.p.email) return r; return {p:{}, id:r.id || text}; }catch(e){} }
  // Delimited text, e.g. "12345|Sara|Al Mansoori|Horizon Expo|sara@x.com" or one field per line
  const parts = text.split(/\r?\n|\||\^|\t|;|(?<=\S),(?=\S)/).map(s => s.trim()).filter(Boolean);
  if(parts.length === 1 && /^[A-Z0-9-]{3,}$/i.test(parts[0]) && !/[a-z]{4,}/i.test(parts[0].replace(/\d/g, ''))) return {p:{}, id:parts[0]};
  p = {}; let id = '';
  const words = [];
  for(const s of parts){
    if(!p.email && EMAIL.test(s)) p.email = s.match(EMAIL)[0];
    else if(!p.tel && PHONE.test(s)) p.tel = s;
    else if(!id && /^[A-Z0-9-]{4,}$/i.test(s) && /\d/.test(s)) id = s;
    else if(/\p{L}/u.test(s)) words.push(s);
  }
  // Two single words in a row are usually first + last name
  if(words.length >= 2 && !/\s/.test(words[0]) && !/\s/.test(words[1]) && !ORG_RX.test(words[1])){ p.name = title(words[0] + ' ' + words[1]); words.splice(0, 2); }
  else if(words.length) p.name = title(words.shift());
  for(const w of words){ if(!p.title && TITLE_RX.test(w)) p.title = title(w); else if(!p.org) p.org = title(w); }
  return {p, id};
}

let BG = null;   // badge-scanner session
async function openBadges(){
  if(!navigator.mediaDevices?.getUserMedia){ msg('scanmsg','Camera not available here.', true); return; }
  stopCam();
  if(!(S.event.on && S.event.name)){
    openEventDlg();
    const f = $('evf'), sub = f.onsubmit;
    $('dlgbody').querySelector('.hint').textContent = 'Badges you scan are tagged with this event, so the leads and the event report stay together.';
    f.onsubmit = e => { sub(e); if(S.event.on) openBadges(); };
    return;
  }
  const el = document.createElement('div'); el.id = 'badges'; el.className = 'ovl';
  el.innerHTML = '<div class="bg-top"><button type="button" class="x" id="bg-x" aria-label="Close badge scanner">×</button><div><b id="bg-ev"></b><span id="bg-ct"></span></div><span class="goal"><i id="bg-goal"></i></span></div>' +
    '<div class="bg-cam"><video id="bg-v" playsinline muted></video><div class="bg-frame"><i></i><i></i><i></i><i></i><span class="bg-laser"></span></div><div class="bg-hint" id="bg-hint">Point at the QR code or barcode on a visitor\'s badge</div></div>' +
    '<div class="bg-sheet" id="bg-sheet"><p class="bg-empty">Scanned leads appear here. Tap a rating while you talk.</p></div>' +
    '<div class="bg-bar"><button type="button" id="bg-torch" hidden>Torch</button><button type="button" id="bg-photo">Read badge text</button><button type="button" class="pri" id="bg-done">Done</button></div>';
  document.body.appendChild(el); $('nav').hidden = true; document.body.style.overflow = 'hidden';
  BG = {el, stream:null, raf:0, last:{}, busy:false, made:[], det:await detector()};
  const head = () => { const g = S.event.goal, n = evToday(); $('bg-ev').textContent = S.event.name; $('bg-ct').textContent = g ? n + ' of ' + g + ' today' : n + ' today'; $('bg-goal').style.width = g ? Math.min(100, n / g * 100) + '%' : '0'; $('bg-goal').parentElement.hidden = !g; };
  BG.head = head; head();
  $('bg-x').onclick = $('bg-done').onclick = closeBadges;
  $('bg-photo').onclick = () => readBadgeText('');
  try{
    BG.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1920}, height:{ideal:1080}}, audio:false});
    const v = $('bg-v'); v.srcObject = BG.stream; await v.play();
    const tr = BG.stream.getVideoTracks()[0];
    if(tr?.getCapabilities?.().torch){ $('bg-torch').hidden = false; let on = false; $('bg-torch').onclick = () => { on = !on; tr.applyConstraints({advanced:[{torch:on}]}).catch(() => {}); $('bg-torch').classList.toggle('on', on); }; }
  }catch(e){ $('bg-hint').textContent = 'Camera permission was denied.'; return; }
  keepAwake(); badgeLoop();
}
function badgeLoop(){
  if(!BG) return;
  const v = $('bg-v');
  const next = () => { if(BG) BG.raf = setTimeout(badgeLoop, 120); };
  if(BG.busy || v.readyState < 2){ next(); return; }
  (async () => {
    let raw = '';
    try{
      if(BG.det){ const r = await BG.det.detect(v); raw = r[0]?.rawValue || ''; }
      else { const q = decode(v, v.videoWidth, v.videoHeight); raw = q?.data || ''; }
    }catch(e){}
    if(raw && Date.now() - (BG.last[raw] || 0) > 6000){ BG.last[raw] = Date.now(); await onBadge(raw); }
    next();
  })();
}
async function onBadge(raw){
  if(!BG) return;
  BG.busy = true; fx?.buzz?.([12,40,12]);
  const fr = $('bg-v').parentElement; fr.classList.remove('hit'); void fr.offsetWidth; fr.classList.add('hit');
  try{
    let {p, id} = parseBadge(raw);
    const dup = S.contacts.find(c => (id && c.badge === id) || (p.email && c.email && c.email.toLowerCase() === p.email.toLowerCase()));
    if(dup){ toast((dup.name || 'This visitor') + ' is already in your leads'); sheetItem(dup, true); return; }
    if(!p.name && !p.email && !p.tel){ await readBadgeText(id || raw); return; }
    addBadgeLead(p, id || '');
  } finally { setTimeout(() => { if(BG) BG.busy = false; }, 900); }
}
// Badge only holds an ID (or nothing readable): read the printed name and company off the badge
async function readBadgeText(id){
  const v = $('bg-v'); if(!v || v.readyState < 2) return;
  BG.busy = true; $('bg-hint').textContent = 'Reading the name on the badge…';
  try{
    const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; cv.getContext('2d').drawImage(v, 0, 0);
    const p = parseCardText(await ocr(cv));
    if(!p.name && !p.org && !p.email){
      if(id) addBadgeLead({name:'Badge ' + id.slice(-8)}, id, true);
      else toast('Couldn\'t read the badge. Hold it flat and closer.', true);
    } else addBadgeLead(p, id, true);
  }catch(e){ toast('The text reader couldn\'t start.', true); }
  finally { if(BG){ BG.busy = false; $('bg-hint').textContent = 'Point at the QR code or barcode on a visitor\'s badge'; } }
}
function addBadgeLead(p, id, check){
  const c = {name:p.name || '', title:p.title || '', org:p.org || '', tel:p.tel || '', email:p.email || '', url:p.url || '', li:p.li || '',
    badge:id || '', src:'badge', event:S.event.name, stage:'New', rating:'', at:Date.now(), id:uid(), check:!!check};
  if(p.country) c.note = p.country;
  S.contacts.unshift(c); save(); autoHook(c); BG.made.push(c.id);
  sheetItem(c); BG.head(); renderEvbar();
  const g = S.event.goal; if(g && evToday() === g){ fx?.burst?.(); toast('Goal reached: ' + g + ' leads today'); }
}
function sheetItem(c, dup){
  const sh = $('bg-sheet'); sh.querySelector('.bg-empty')?.remove();
  sh.querySelector('[data-c="'+CSS.escape(c.id)+'"]')?.remove();
  const d = document.createElement('div'); d.className = 'bg-item' + (dup ? ' dup' : ''); d.dataset.c = c.id;
  const draw = () => {
    d.innerHTML = '<span class="mono">'+esc(initials(c.name))+'</span><div class="who2"><b>'+esc(c.name || 'Unnamed visitor')+'</b><small>'+esc(dup ? 'Already scanned' : [c.title, c.org].filter(Boolean).join(' · ') || (c.check ? 'Check the details' : ''))+'</small></div>' +
      '<div class="rate">'+Object.entries(RATE).map(([k,[l]]) => '<button type="button" data-r="'+k+'" aria-pressed="'+(c.rating===k)+'">'+l+'</button>').join('')+'</div>' +
      '<div class="bg-more"><input placeholder="Quick note" value="'+esc(c.note || '')+'"><button type="button" data-e>Edit</button>'+(dup ? '' : '<button type="button" data-u>Undo</button>')+'</div>';
    d.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { c.rating = c.rating === b.dataset.r ? '' : b.dataset.r; save(); fx?.buzz?.(8); draw(); });
    const inp = d.querySelector('input'); inp.onchange = () => { c.note = inp.value.trim(); save(); };
    d.querySelector('[data-e]').onclick = () => editQuick(c, draw);
    d.querySelector('[data-u]') && (d.querySelector('[data-u]').onclick = () => { S.contacts = S.contacts.filter(k => k !== c); save(); d.remove(); BG.head(); renderEvbar(); toast('Removed'); });
  };
  draw(); sh.prepend(d); sh.scrollTop = 0;
}
function editQuick(c, done){
  openDlg('<h3>Visitor details</h3><form id="qe"><div class="two"><label>Name<input id="qe-name"></label><label>Job title<input id="qe-title"></label></div><label>Company<input id="qe-org"></label><div class="two"><label>Phone<input id="qe-tel" type="tel"></label><label>Email<input id="qe-email" type="email"></label></div><div class="acts"><button class="pri" type="submit">Save</button></div></form>');
  for(const f of ['name','title','org','tel','email']) $('qe-'+f).value = c[f] || '';
  $('qe').onsubmit = e => { e.preventDefault(); for(const f of ['name','title','org','tel','email']) c[f] = $('qe-'+f).value.trim(); c.check = false; save(); dlg.close(); done(); };
}
function closeBadges(){
  if(!BG) return;
  clearTimeout(BG.raf); BG.stream?.getTracks().forEach(t => t.stop());
  const n = BG.made.length; BG.el.remove(); BG = null;
  $('nav').hidden = false; document.body.style.overflow = '';
  try{ wake?.release(); }catch(e){}
  renderList(); renderEvbar();
  if(n) msg('scanmsg', n + (n === 1 ? ' lead' : ' leads') + ' added from badges. Find them under Leads.');
}
$('badgecta').addEventListener('click', openBadges);

// =====================================================================
// 3. Visitor kiosk: visitors type in their own details at the stand
// =====================================================================
let KS = null;
const INTERESTS_KEY = 'tappio-kiosk';
const kioskCfg = () => { try{ return JSON.parse(localStorage.getItem(INTERESTS_KEY) || '{}'); }catch(e){ return {}; } };
function openKioskSetup(){
  if(!S.cards.some(hasProfile)){ msg('cardmsg','Add your name to your card first.', true); show('edit'); return; }
  const k = kioskCfg();
  openDlg('<h3>Visitor kiosk</h3><p class="hint">Hand a phone or tablet to visitors at your stand. They type in their details and get your card back. Every sign-up is saved as a lead'+(S.event.on && S.event.name ? ' tagged <b>'+esc(S.event.name)+'</b>' : '')+'.</p>' +
    '<form id="ksf"><label>Welcome message<input id="ks-h" maxlength="60" placeholder="Leave your details and we\'ll be in touch"></label>' +
    '<label>Interests visitors can tick <small style="font-weight:400;color:var(--mute)">(comma separated, optional)</small><input id="ks-i" placeholder="e.g. Pricing, Demo, Partnership"></label>' +
    '<p class="hint" style="margin:0">To leave the kiosk, press and hold <b>×</b> for 2 seconds'+(getLock() ? ', then enter your app PIN' : '')+'.</p>' +
    '<div class="acts"><button class="pri" type="submit">Start kiosk</button></div></form>');
  $('ks-h').value = k.h || ''; $('ks-i').value = (k.i || []).join(', ');
  $('ksf').onsubmit = e => { e.preventDefault(); const cfg = {h:$('ks-h').value.trim(), i:$('ks-i').value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8)}; try{ localStorage.setItem(INTERESTS_KEY, JSON.stringify(cfg)); }catch(_){} dlg.close(); startKiosk(cfg); };
}
async function startKiosk(cfg){
  const me = S.cards.find(hasProfile) || card();
  const el = document.createElement('div'); el.id = 'kiosk'; el.className = 'ovl';
  document.body.appendChild(el); $('nav').hidden = true; document.body.style.overflow = 'hidden';
  KS = {el, cfg, me, n:0};
  try{ await document.documentElement.requestFullscreen?.(); }catch(e){}
  keepAwake(); kioskForm();
}
function kioskForm(){
  const {el, cfg, me} = KS, g = S.event.goal, n = evToday();
  el.innerHTML = '<button type="button" class="x hold" id="k-x" aria-label="Press and hold to leave the kiosk"><span></span>×</button>' +
    '<div class="k-in"><div class="k-brand">'+(me.logo ? '<img alt="" src="'+esc(me.logo)+'">' : '<span class="mono">'+esc(initials(me.org || me.name))+'</span>')+'<div><b>'+esc(me.org || me.name || '')+'</b>'+(S.event.on && S.event.name ? '<small>'+esc(S.event.name)+'</small>' : '')+'</div></div>' +
    '<h2>'+esc(cfg.h || 'Leave your details and we\'ll be in touch')+'</h2>' +
    '<form id="kf" autocomplete="off"><div class="two"><label>Full name<input id="k-name" required autocomplete="off" enterkeyhint="next"></label><label>Company<input id="k-org" autocomplete="off" enterkeyhint="next"></label></div>' +
    '<div class="two"><label>Job title<input id="k-title" autocomplete="off" enterkeyhint="next"></label><label>Mobile<input id="k-tel" type="tel" inputmode="tel" autocomplete="off" enterkeyhint="next"></label></div>' +
    '<label>Email<input id="k-email" type="email" inputmode="email" autocomplete="off" enterkeyhint="done"></label>' +
    (cfg.i?.length ? '<div><span class="lbl">I\'m interested in</span><div class="k-int">'+cfg.i.map(t => '<button type="button" aria-pressed="false">'+esc(t)+'</button>').join('')+'</div></div>' : '') +
    '<label class="k-ok"><input type="checkbox" id="k-ok" required> I agree that '+esc(me.org || me.name || 'this exhibitor')+' can contact me about my visit.</label>' +
    '<div class="msg" id="kmsg"></div><button class="pri k-go" type="submit">Send my details</button></form>' +
    (g ? '<div class="k-goal"><span class="goal"><i style="width:'+Math.min(100, n / g * 100)+'%"></i></span></div>' : '') + '</div>';
  el.querySelectorAll('.k-int button').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
  $('kf').onsubmit = e => {
    e.preventDefault();
    const v = id => $('k-'+id).value.trim();
    if(!v('email') && !v('tel')){ msg('kmsg','Please add your email or mobile so we can reach you.', true); return; }
    const ints = [...el.querySelectorAll('.k-int [aria-pressed=true]')].map(b => b.textContent);
    const c = {name:capName(v('name')), org:v('org'), title:v('title'), tel:v('tel'), email:v('email'), src:'kiosk', event:S.event.on ? S.event.name : '', stage:'New', rating:'', at:Date.now(), id:uid(),
      note:ints.length ? 'Interested in: ' + ints.join(', ') : ''};
    S.contacts.unshift(c); save(); autoHook(c); KS.n++;
    kioskThanks(c);
  };
  holdToExit($('k-x'));
  setTimeout(() => $('k-name')?.focus(), 300);
}
function kioskThanks(c){
  const {el, me} = KS;
  fx?.burst?.();
  el.innerHTML = '<div class="k-in k-thanks"><div class="k-tick">✓</div><h2>Thank you'+(c.name ? ', ' + esc(c.name.split(' ')[0]) : '')+'!</h2><p>We\'ll be in touch soon. Scan to save our contact:</p><div class="q">'+qrSvg(cardLink(me))+'</div><button type="button" class="sec" id="k-next">Next visitor</button></div>';
  $('k-next').onclick = kioskForm;
  clearTimeout(KS.t); KS.t = setTimeout(() => KS && $('k-next') && kioskForm(), 12000);
}
function holdToExit(btn){
  let t = 0;
  const start = e => { e.preventDefault(); btn.classList.add('holding'); t = setTimeout(async () => { btn.classList.remove('holding'); fx?.buzz?.(30); if(getLock() && !(await kioskPin())) return; closeKiosk(); }, 2000); };
  const end = () => { clearTimeout(t); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', start); ['pointerup','pointerleave','pointercancel'].forEach(x => btn.addEventListener(x, end));
  btn.addEventListener('click', e => { e.preventDefault(); toast('Press and hold to leave the kiosk'); });
}
function kioskPin(){
  return new Promise(ok => {
    openDlg('<h3>Enter your app PIN</h3><form id="kpf"><input id="kp" type="password" inputmode="numeric" autocomplete="off" maxlength="8"><div class="msg" id="kpm"></div><div class="acts"><button class="pri" type="submit">Leave kiosk</button></div></form>');
    $('kp').focus(); let done = false;
    dlg.addEventListener('close', () => { if(!done) ok(false); }, {once:true});
    $('kpf').onsubmit = async e => { e.preventDefault(); const L = getLock(); if(await sha(L.salt + $('kp').value) === L.hash){ done = true; dlg.close(); ok(true); } else msg('kpm','Wrong PIN.', true); };
  });
}
function closeKiosk(){
  if(!KS) return;
  clearTimeout(KS.t); const n = KS.n; KS.el.remove(); KS = null;
  $('nav').hidden = false; document.body.style.overflow = '';
  try{ wake?.release(); }catch(e){}
  if(document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  renderList(); renderEvbar();
  if(n) toast(n + (n === 1 ? ' visitor' : ' visitors') + ' signed up');
}
$('t-kiosk').addEventListener('click', openKioskSetup);

// =====================================================================
// 4. Post-event report
// =====================================================================
function pickReport(){
  const evs = [...new Set(S.contacts.map(c => c.event).filter(Boolean))].map(e => [e, S.contacts.filter(c => c.event === e)]).sort((a, b) => Math.max(...b[1].map(c => c.at)) - Math.max(...a[1].map(c => c.at)));
  if(!evs.length){ openDlg('<h3>Event report</h3><p class="hint">No event leads yet. Turn on event mode on the Scan screen, and every lead you capture is tagged with the event. Then come back here for the report.</p>'); return; }
  if(evs.length === 1){ openReport(evs[0][0]); return; }
  openDlg('<h3>Event report</h3><p class="hint">Pick an event.</p><div class="crm">' + evs.map(([e, l]) => '<button type="button" data-e="'+esc(e)+'"><span class="ic">'+l.length+'</span><span>'+esc(e)+'<small>'+esc(fmtDate(Math.min(...l.map(c => c.at))))+' – '+esc(fmtDate(Math.max(...l.map(c => c.at))))+'</small></span></button>').join('') + '</div>');
  $('dlgbody').querySelectorAll('[data-e]').forEach(b => b.onclick = () => openReport(b.dataset.e));
}
function reportData(ev){
  const L = S.contacts.filter(c => c.event === ev), me = S.cards.find(hasProfile) || {};
  const days = {}; for(const c of L){ const d = dayStart(new Date(c.at)); days[d] = (days[d] || 0) + 1; }
  const dayList = Object.entries(days).map(([d, n]) => [+d, n]).sort((a, b) => a[0] - b[0]);
  const by = f => L.reduce((o, c) => (o[f(c)] = (o[f(c)] || 0) + 1, o), {});
  const rate = by(c => c.rating || 'none'), stage = by(c => stageOf(c)), src = by(c => c.src || 'manual');
  const followed = L.filter(c => c.followedAt).length, meetings = L.reduce((n, c) => n + (c.meetings || []).filter(m => m.kind !== 'all').length, 0);
  const orgs = by(c => (c.org || '').trim()); delete orgs[''];
  const hot = L.filter(c => c.rating === 'hot').sort((a, b) => STAGES.indexOf(stageOf(b)) - STAGES.indexOf(stageOf(a)) || b.at - a.at);
  const hours = Array(24).fill(0); for(const c of L) hours[new Date(c.at).getHours()]++;
  const peak = hours.indexOf(Math.max(...hours));
  return {ev, L, me, dayList, rate, stage, src, followed, meetings, orgs:Object.entries(orgs).sort((a, b) => b[1] - a[1]), hot, peak, from:Math.min(...L.map(c => c.at)), to:Math.max(...L.map(c => c.at))};
}
const hourLbl = h => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, {hour:'numeric'});
function reportHtml(R){
  const n = R.L.length, pct = x => n ? Math.round(x / n * 100) : 0;
  const dateRange = new Date(R.from).toDateString() === new Date(R.to).toDateString() ? new Date(R.from).toLocaleDateString(undefined, {day:'numeric', month:'long', year:'numeric'})
    : new Date(R.from).toLocaleDateString(undefined, {day:'numeric', month:'short'}) + ' – ' + new Date(R.to).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});
  const maxDay = Math.max(1, ...R.dayList.map(d => d[1]));
  const bars = R.dayList.length > 1 ? '<div class="rp-days">' + R.dayList.map(([d, v]) => '<div><em>'+v+'</em><i style="height:'+Math.max(6, v / maxDay * 100)+'%"></i><span>'+esc(new Date(d).toLocaleDateString(undefined, {weekday:'short', day:'numeric'}))+'</span></div>').join('') + '</div>' : '';
  const seg = [['hot', RATE.hot], ['warm', RATE.warm], ['cold', RATE.cold], ['none', ['Not rated', '#c9c9c6']]].filter(([k]) => R.rate[k]);
  const pipeMax = Math.max(1, ...STAGES.map(s => R.stage[s] || 0));
  return '<div class="rp">' +
    '<div class="rp-hd"><div><small>Event report</small><h2>'+esc(R.ev)+'</h2><p>'+esc(dateRange)+(R.me.name ? ' · ' + esc(R.me.name) : '')+(R.me.org ? ', ' + esc(R.me.org) : '')+'</p></div><span class="rp-logo">tapp<i>io</i></span></div>' +
    '<div class="rp-kpi"><div class="dk"><b>'+n+'</b><span>Leads captured</span></div><div class="ho"><b>'+(R.rate.hot || 0)+'</b><span>Hot leads</span></div><div><b>'+R.meetings+'</b><span>Meetings</span></div><div><b>'+pct(R.followed)+'%</b><span>Followed up</span></div></div>' +
    '<h4>Lead quality</h4><div class="rp-seg">'+seg.map(([k, [l, col]]) => '<i style="flex:'+R.rate[k]+';background:'+col+'"></i>').join('')+'</div><div class="rp-leg">'+seg.map(([k, [l, col]]) => '<span><i style="background:'+col+'"></i>'+esc(l)+' '+R.rate[k]+' ('+pct(R.rate[k])+'%)</span>').join('')+'</div>' +
    (bars ? '<h4>Leads per day</h4>' + bars : '') +
    '<h4>Pipeline</h4><div class="rp-pipe">'+STAGES.map(s => '<div><span>'+s+'</span><span><i style="width:'+((R.stage[s] || 0) / pipeMax * 100)+'%'+(s === 'Won' ? ';background:#2fb36d' : s === 'Lost' ? ';background:#adb5bd' : '')+'"></i></span><em>'+(R.stage[s] || 0)+'</em></div>').join('')+'</div>' +
    '<div class="rp-two"><div><h4>How leads were captured</h4><ul class="rp-ul">'+Object.entries(R.src).sort((a, b) => b[1] - a[1]).map(([k, v]) => '<li><span>'+esc(SRC[k] || 'Added')+'</span><b>'+v+'</b></li>').join('')+'</ul>' +
    (n > 2 ? '<p class="rp-note">Busiest hour: <b>'+esc(hourLbl(R.peak))+'</b></p>' : '') + '</div>' +
    '<div><h4>Top companies</h4><ul class="rp-ul">'+(R.orgs.length ? R.orgs.slice(0, 6).map(([o, v]) => '<li><span>'+esc(o)+'</span><b>'+v+'</b></li>').join('') : '<li><span>No company names captured</span></li>')+'</ul></div></div>' +
    '<h4>Hot leads</h4>' + (R.hot.length ? '<table class="rp-t"><tr><th>Name</th><th>Company</th><th>Stage</th><th>Note</th></tr>' + R.hot.slice(0, 15).map(c => '<tr><td><b>'+esc(c.name || c.email || '')+'</b>'+(c.title ? '<br><small>'+esc(c.title)+'</small>' : '')+'</td><td>'+esc(c.org || '')+'</td><td>'+esc(stageOf(c))+'</td><td>'+esc((c.note || c.meetings?.slice(-1)[0]?.summary?.summary || '').slice(0, 110))+'</td></tr>').join('') + '</table>' + (R.hot.length > 15 ? '<p class="rp-note">+ '+(R.hot.length - 15)+' more hot leads</p>' : '') : '<p class="rp-note">No leads rated Hot yet.</p>') +
    '<p class="rp-ft">Made with Tappio on '+esc(new Date().toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}))+'. Data from this phone only.</p></div>';
}
function reportText(R){
  const n = R.L.length;
  return [R.ev + ': event report', '', n + ' leads · ' + (R.rate.hot || 0) + ' hot · ' + (R.rate.warm || 0) + ' warm · ' + (R.rate.cold || 0) + ' cold', R.meetings + ' meetings · ' + R.followed + ' followed up so far',
    '', 'Pipeline: ' + STAGES.filter(s => R.stage[s]).map(s => s + ' ' + R.stage[s]).join(', '),
    R.hot.length ? '\nHot leads:\n' + R.hot.slice(0, 15).map(c => '• ' + [c.name, c.org].filter(Boolean).join(', ') + (c.note ? ': ' + c.note.slice(0, 80) : '')).join('\n') : ''].filter(x => x !== null).join('\n');
}
function openReport(ev){
  const R = reportData(ev);
  openDlg(reportHtml(R) + '<div class="acts rp-acts"><button class="pri" type="button" id="rp-pdf">Save as PDF</button><button class="sec" type="button" id="rp-share">Share summary</button><button class="sec" type="button" id="rp-csv">Leads (CSV)</button></div><div class="msg" id="rpmsg"></div>');
  dlg.classList.add('wide');
  dlg.addEventListener('close', () => dlg.classList.remove('wide'), {once:true});
  $('rp-pdf').onclick = () => printReport(R);
  $('rp-share').onclick = async () => {
    const t = reportText(R);
    try{ if(navigator.share){ await navigator.share({title:R.ev + ' report', text:t}); return; } await navigator.clipboard.writeText(t); msg('rpmsg','Summary copied. Paste it into an email or WhatsApp.'); }
    catch(e){ if(e.name !== 'AbortError') msg('rpmsg','Sharing was blocked.', true); }
  };
  $('rp-csv').onclick = () => {
    const cols = ['name','title','org','tel','email','rating','stage','note','src','at'], q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const rows = [cols.join(',')].concat(R.L.map(c => cols.map(k => q(k === 'at' ? new Date(c.at).toISOString() : k === 'src' ? SRC[c.src] || 'Added' : k === 'stage' ? stageOf(c) : c[k])).join(',')));
    download(R.ev.replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '_') + '_leads.csv', '\ufeff' + rows.join('\r\n'), 'text/csv');
  };
}
function printReport(R){
  let p = document.getElementById('print');
  if(!p){ p = document.createElement('div'); p.id = 'print'; document.body.appendChild(p); }
  p.innerHTML = reportHtml(R);
  const t = document.title; document.title = R.ev + ' - Tappio report';
  dlg.close();
  setTimeout(() => { window.print(); setTimeout(() => { document.title = t; p.innerHTML = ''; }, 500); }, 100);
}
$('t-report').addEventListener('click', pickReport);
$('rep2').addEventListener('click', pickReport);

window.tappioEvents = {parseBadge, openTimeline, openReport, startKiosk, openBadges};
})();
