// Add to Google Wallet. The pass is signed by the web01labs Wallet service (wallet-worker/),
// whose address lives in a small file on the website, so it can be switched on or moved without a new app build.
import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { Card, funOf, pack } from './core';

const CONFIG = 'https://web01labs.com/tappio/wallet.json';
let endpoint: Promise<string | null> | null = null;

function loadEndpoint(){
  if(!endpoint) endpoint = fetch(CONFIG + '?v=' + Math.floor(Date.now() / 36e5), {cache: 'no-store'})
    .then(r => r.ok ? r.json() : null).then(d => (d && typeof d.endpoint === 'string' && /^https:\/\//.test(d.endpoint)) ? d.endpoint.replace(/\/$/, '') : null)
    .catch(() => { endpoint = null; return null; });
  return endpoint;
}

/** True when Google Wallet is set up and this device can use it (Android, or a browser that isn't on iPhone). */
export function useGoogleWallet(){
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if(Platform.OS === 'ios') return;
    if(Platform.OS === 'web' && typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    let live = true; loadEndpoint().then(e => { if(live) setOk(!!e); }); return () => { live = false; };
  }, []);
  return ok;
}

/** Makes the pass for this card and opens Google Wallet to save it. */
export async function addToGoogleWallet(p: Card){
  const e = await loadEndpoint();
  if(!e) throw new Error('Google Wallet isn’t available right now');
  const r = await fetch(e + '/pass', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({c: pack(p), bg: funOf(p).bg})});
  const d = await r.json().catch(() => ({}));
  if(!r.ok || !d.url) throw new Error(d.error || 'Could not make the pass');
  await Linking.openURL(d.url);
}
