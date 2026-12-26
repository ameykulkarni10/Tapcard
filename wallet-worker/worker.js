// Tappio → Google Wallet
// A tiny Cloudflare Worker that turns a Tappio card into a Google Wallet pass.
// It signs the pass with the web01labs service account and hands back a "Save to Google Wallet" link.
// Nothing is stored here: the card arrives, the pass is made in Google Wallet, the request ends.
//
// Settings (Cloudflare → Worker → Settings → Variables and secrets):
//   ISSUER_ID  (text)    your Google Wallet issuer ID, e.g. 3388000000012345678
//   SA_EMAIL   (text)    the service account email, e.g. tappio-wallet@your-project.iam.gserviceaccount.com
//   SA_KEY     (secret)  the "private_key" value from the service account's JSON key file
//
// Request:  POST /pass   {"c": "<packed card from the app>", "bg": "#ffcc44"}
// Response: {"url": "https://pay.google.com/gp/v/save/…"}

const API = 'https://walletobjects.googleapis.com/walletobjects/v1';
const SITE = 'https://web01labs.com/tappio/';
const LOGO = SITE + 'img/icon-512.png';
const MAX = 4000;                // a packed card is well under this
const HEX = /^#[0-9a-f]{6}$/i;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', ...CORS}});

export default {
  async fetch(req, env){
    if(req.method === 'OPTIONS') return new Response(null, {headers: CORS});
    const url = new URL(req.url);
    if(url.pathname === '/') return json({ok: true, service: 'Tappio Google Wallet'});
    if(url.pathname !== '/pass' || req.method !== 'POST') return json({error: 'Not found'}, 404);
    if(!env.ISSUER_ID || !env.SA_EMAIL || !env.SA_KEY) return json({error: 'The Wallet service is not set up yet'}, 503);
    try{
      const body = await req.json();
      const code = String(body.c || '');
      if(!code || code.length > MAX || !/^[A-Za-z0-9_-]+$/.test(code)) return json({error: 'Invalid card'}, 400);
      const card = unpack(code);
      if(!card || !(card.name || card.email || card.tel)) return json({error: 'The card needs a name, phone or email'}, 400);
      const bg = HEX.test(body.bg || '') ? body.bg : '#ff5b1f';
      const link = await saveLink(env, card, code, bg);
      return json({url: link});
    }catch(e){
      return json({error: 'Could not make the pass', detail: String(e && e.message || e).slice(0, 300)}, 500);
    }
  },
};

// ---------- the pass ----------

export async function saveLink(env, card, code, bg, fetchImpl = fetch){
  const key = await importKey(env.SA_KEY);
  const token = await accessToken(env.SA_EMAIL, key, fetchImpl);
  const classId = env.ISSUER_ID + '.tappio_card';
  await ensureClass(token, classId, fetchImpl);
  const objectId = env.ISSUER_ID + '.c' + (await sha256hex(code + bg)).slice(0, 40);
  await upsertObject(token, buildObject(card, code, bg, classId, objectId), fetchImpl);
  const jwt = await signJwt({iss: env.SA_EMAIL, aud: 'google', typ: 'savetowallet', origins: [], payload: {genericObjects: [{id: objectId}]}}, key);
  return 'https://pay.google.com/gp/v/save/' + jwt;
}

const ls = v => ({defaultValue: {language: 'en-US', value: clip(v, 120)}});
const clip = (v, n) => String(v || '').trim().slice(0, n);

export function buildObject(card, code, bg, classId, id){
  const cardLink = 'https://web01labs.com/c/#c=' + code;
  const text = [];
  if(card.tel) text.push({id: 'tel', header: 'Phone', body: clip(card.tel, 40)});
  if(card.email) text.push({id: 'email', header: 'Email', body: clip(card.email, 80)});
  if(card.url) text.push({id: 'web', header: 'Website', body: clip(card.url, 80)});
  if(card.adr) text.push({id: 'adr', header: 'Address', body: clip(card.adr, 160)});
  const uris = [{id: 'card', uri: cardLink, description: 'Open my card'}];
  if(card.tel) uris.push({id: 'call', uri: 'tel:' + card.tel.replace(/[^\d+]/g, ''), description: 'Call'});
  if(card.email) uris.push({id: 'mail', uri: 'mailto:' + clip(card.email, 80), description: 'Email'});
  if(card.url) uris.push({id: 'site', uri: /^https?:\/\//i.test(card.url) ? card.url : 'https://' + card.url, description: 'Website'});
  const o = {
    id, classId,
    state: 'ACTIVE',
    cardTitle: ls(card.org || 'Tappio'),
    header: ls(card.name || card.email || card.tel),
    logo: {sourceUri: {uri: LOGO}, contentDescription: ls('Tappio')},
    hexBackgroundColor: bg,
    barcode: {type: 'QR_CODE', value: cardLink, alternateText: 'Scan to save my contact'},
    textModulesData: text,
    linksModuleData: {uris},
  };
  if(card.title) o.subheader = ls(card.title);
  return o;
}

async function ensureClass(token, classId, fetchImpl){
  // The class is created once; after that the API answers 409 (already exists), which is fine
  const r = await fetchImpl(API + '/genericClass', {method: 'POST', headers: auth(token), body: JSON.stringify({id: classId})});
  if(!r.ok && r.status !== 409) throw new Error('class ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

async function upsertObject(token, obj, fetchImpl){
  let r = await fetchImpl(API + '/genericObject', {method: 'POST', headers: auth(token), body: JSON.stringify(obj)});
  if(r.status === 409) r = await fetchImpl(API + '/genericObject/' + encodeURIComponent(obj.id), {method: 'PUT', headers: auth(token), body: JSON.stringify(obj)});
  if(!r.ok) throw new Error('object ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
const auth = token => ({'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'});

// ---------- Google sign-in for the service account ----------

let cached = {token: '', exp: 0};
async function accessToken(email, key, fetchImpl){
  const now = Math.floor(Date.now() / 1000);
  if(cached.token && cached.exp > now + 60) return cached.token;
  const assertion = await signJwt({iss: email, scope: 'https://www.googleapis.com/auth/wallet_object.issuer', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600}, key);
  const r = await fetchImpl('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + assertion});
  if(!r.ok) throw new Error('sign-in ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const d = await r.json();
  cached = {token: d.access_token, exp: now + (d.expires_in || 3600)};
  return cached.token;
}

// ---------- small helpers: JWT, base64url, card unpacking ----------

const enc = new TextEncoder();
const b64url = bytes => { let s = ''; for(const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

export async function importKey(pem){
  const body = String(pem).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(body), ch => ch.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', der, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']);
}

export async function signJwt(claims, key){
  const head = b64url(enc.encode(JSON.stringify({alg: 'RS256', typ: 'JWT'})));
  const body = b64url(enc.encode(JSON.stringify(claims)));
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + body)));
  return head + '.' + body + '.' + b64url(sig);
}

async function sha256hex(s){
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  return [...h].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function unpack(code){
  try{
    const b = atob(code.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length + 3) % 4));
    const raw = new TextDecoder().decode(Uint8Array.from(b, ch => ch.charCodeAt(0)));
    if(raw.charAt(0) === '{'){ const o = JSON.parse(raw); return o && typeof o === 'object' ? o : null; }
    // compact links: values in a fixed order, separated by \u001f (see mobile/src/lib/core.ts)
    const V2 = ['name','title','org','tel','email','t','wa','url','li','adr','ig','x','bio','na','ta','oa','c1','c2'];
    const o = {}; raw.split('\u001f').forEach((v, i) => { if(V2[i] && v) o[V2[i]] = v; });
    return o;
  }catch(e){ return null; }
}
