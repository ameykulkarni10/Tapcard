// App state, saved on the phone only (SQLite key-value store; browser storage on web).
import { create } from 'zustand';
import { Card, Contact, DEFAULT_TPL, RATE, SRC, Template, stageOf, uid, dayStart, fmtDate, fmtDur } from './core';

import { kv } from './kv';
import { deleteVoice } from './voice';

export const KEY = 'tapcard';
export type EventMode = { name: string; on: boolean; goal?: number };
export type Hook = { url: string; auto: boolean };
export type Prefs = { lang: string; mode: 'auto' | 'light' | 'dark'; onboarded?: boolean; lock?: { salt: string; hash: string; bio?: boolean } };
type Data = { cards: Card[]; active: number; contacts: Contact[]; event: EventMode; templates: Template[]; hook: Hook; prefs: Prefs };

function load(): Data {
  const d: Data = { cards: [], active: 0, contacts: [], event: {name: '', on: false}, templates: DEFAULT_TPL, hook: {url: '', auto: false}, prefs: {lang: 'en-US', mode: 'auto'} };
  try{
    const raw = kv.getItemSync(KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(Array.isArray(o.cards)) d.cards = o.cards;
      d.active = o.active || 0;
      if(Array.isArray(o.contacts)) d.contacts = o.contacts;
      if(o.event) d.event = o.event;
      if(Array.isArray(o.templates) && o.templates.length) d.templates = o.templates;
      if(o.hook) d.hook = o.hook;
      if(o.prefs) d.prefs = {...d.prefs, ...o.prefs};
    }
  }catch(e){}
  if(!d.cards.length) d.cards = [{id: uid(), label: 'Work', t: 'sunny'}];
  if(d.active >= d.cards.length) d.active = 0;
  return d;
}

const log = (c: Contact, k: string, t: string, at = Date.now()) => { const l = [...(c.log || []), {at, k, t}]; return l.length > 200 ? l.slice(-200) : l; };

// Compare old and new versions of a lead and add history entries for what changed
function withHistory(o: Contact, n: Contact): Contact {
  let l = n.log || o.log || [];
  const add = (k: string, t: string) => { l = log({...n, log: l}, k, t); };
  if((n.rating || '') !== (o.rating || '')) add('rate', n.rating ? 'Rated ' + RATE[n.rating][0] : 'Rating cleared');
  if(stageOf(n) !== stageOf(o)) add('stage', 'Moved to ' + stageOf(n));
  if((n.note || '') !== (o.note || '') && n.note) add('note', 'Note: ' + n.note.slice(0, 140));
  if((n.event || '') !== (o.event || '') && n.event) add('event', 'Tagged ' + n.event);
  if(n.voice && !o.voice) add('voice', 'Voice note recorded');
  if((n.meetings?.length || 0) > (o.meetings?.length || 0)){ const m = n.meetings![n.meetings!.length - 1]; add('meet', m.kind === 'all' ? 'Summarised all notes' : 'Meeting' + (m.dur ? ' (' + fmtDur(m.dur) + ')' : '') + (m.summary?.summary ? ': ' + m.summary.summary.slice(0, 120) : '')); }
  if((n.followedAt || 0) > (o.followedAt || 0)) add('follow', 'Followed up');
  if(n.remindAt && n.remindAt !== o.remindAt) add('remind', 'Reminder set for ' + fmtDate(n.remindAt));
  return {...n, log: l};
}

type State = Data & {
  card: () => Card;
  saveCard: (p: Partial<Card>) => void;
  addCard: () => void;
  removeCard: (id: string) => void;
  setActive: (i: number) => void;
  addContact: (c: Partial<Contact>) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  removeContact: (id: string) => void;
  addHistory: (id: string, t: string) => void;
  setEvent: (e: EventMode) => void;
  setTemplates: (t: Template[]) => void;
  setHook: (h: Hook) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  restore: (o: any) => number;
  todayAtEvent: () => number;
};

export const useApp = create<State>((set, get) => ({
  ...load(),
  card: () => get().cards[get().active] || get().cards[0],
  saveCard: p => set(s => ({cards: s.cards.map((c, i) => i === s.active ? {...c, ...p} : c)})),
  addCard: () => set(s => ({cards: [...s.cards, {id: uid(), label: 'Card ' + (s.cards.length + 1), t: 'titanium'}], active: s.cards.length})),
  removeCard: id => set(s => { const cards = s.cards.filter(c => c.id !== id); return cards.length ? {cards, active: 0} : s; }),
  setActive: i => set({active: i}),
  addContact: c => {
    const n: Contact = {stage: 'New', rating: '', ...c, id: c.id || uid(), at: c.at || Date.now()};
    let l = log(n, 'add', (SRC[n.src || 'manual'] || 'Added') + (n.event ? ' at ' + n.event : ''), n.at);
    if(n.rating) l = log({...n, log: l}, 'rate', 'Rated ' + RATE[n.rating][0], n.at + 1);
    if(n.note) l = log({...n, log: l}, 'note', 'Note: ' + n.note.slice(0, 140), n.at + 2);
    n.log = l;
    set(s => ({contacts: [n, ...s.contacts]}));
    return n;
  },
  updateContact: (id, patch) => set(s => ({contacts: s.contacts.map(c => c.id === id ? withHistory(c, {...c, ...patch}) : c)})),
  removeContact: id => { deleteVoice(id); set(s => ({contacts: s.contacts.filter(c => c.id !== id)})); },
  addHistory: (id, t) => set(s => ({contacts: s.contacts.map(c => c.id === id ? {...c, log: log(c, 'note', t)} : c)})),
  setEvent: event => set({event}),
  setTemplates: templates => set({templates}),
  setHook: hook => set({hook}),
  setPrefs: p => set(s => ({prefs: {...s.prefs, ...p}})),
  // Merge a backup (from this app or the web app); returns how many leads were added
  restore: o => {
    const s = get(); let added = 0;
    const have = new Set(s.contacts.map(c => c.id));
    const contacts = [...s.contacts];
    for(const c of o.contacts || []) if(c && c.id && !have.has(c.id)){ contacts.push(c); added++; }
    contacts.sort((a, b) => b.at - a.at);
    const cards = s.cards.length === 1 && !s.cards[0].name && Array.isArray(o.cards) && o.cards.length ? o.cards : s.cards;
    set({contacts, cards, event: o.event?.name && !s.event.name ? o.event : s.event, templates: Array.isArray(o.templates) && o.templates.length ? o.templates : s.templates});
    return added;
  },
  todayAtEvent: () => { const s = get(); return s.event.on && s.event.name ? s.contacts.filter(c => c.event === s.event.name && c.at >= dayStart()).length : 0; },
}));

// Save on every change (small debounce keeps typing smooth)
let t: ReturnType<typeof setTimeout> | undefined;
const write = (s: State) => { try{ kv.setItemSync(KEY, JSON.stringify({cards: s.cards, active: s.active, contacts: s.contacts, event: s.event, templates: s.templates, hook: s.hook, prefs: s.prefs})); return true; }catch(e){ return false; } };
/** Write everything to the phone right now (used by the Save button). Returns false if storage failed. */
export function saveNow(){ clearTimeout(t); return write(useApp.getState()); }
useApp.subscribe(s => {
  clearTimeout(t);
  t = setTimeout(() => { write(s); }, 250);
});

export const backupJson = () => { const s = useApp.getState(); return JSON.stringify({app: 'Tappio', v: 2, at: new Date().toISOString(), cards: s.cards, active: s.active, contacts: s.contacts, event: s.event, templates: s.templates, hook: s.hook}, null, 1); };
