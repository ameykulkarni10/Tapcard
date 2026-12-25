// On-phone meeting summary: picks the key sentences, action items, amounts and dates. No servers, no AI service.
import { Contact, Rating, Summary } from './core';

const STOP = new Set('next last over around about into also great thanks thank stopping please three four five first second year years month week day days time a an the and or but if then so to of in on at by for with from as is are was were be been being it its this that these those i you he she we they me him her us them my your our their mine yours what which who whom when where why how all any both each few more most other some such no nor not only own same than too very can will just don should now um uh like yeah okay ok yes also really actually about would could there here have has had do does did get got go going one two know think want let well right sure thing things lot coming come came stand around need needs would make made take give look looking much many said says tell told'.split(' '));
const AMOUNT = /(?:AED|USD|EUR|GBP|SAR|\$|€|£|dhs?)\s?\d[\d,.]*\s?(?:k|m|million|thousand)?|\d[\d,.]*\s?(?:k|m)?\s?(?:AED|dirhams?|dollars?|euros?|pounds?|riyals?)|\d[\d,.]*\s?(?:percent|%)|\d[\d,.]*\s?(?:million|thousand|units|pieces|pcs|halls?|stands?|sqm|square met(?:er|re)s?|people|guests|delegates)/gi;
const DATEW = /\b(?:today|tomorrow|tonight|next (?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this (?:week|month|friday|monday|weekend)|end of (?:the )?(?:week|month|year|quarter)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s?\d{0,2}(?:st|nd|rd|th)?|q[1-4]|\d{1,2}(?:st|nd|rd|th)(?: of \w+)?|in (?:two|three|\d+) (?:days|weeks|months))\b/gi;
const DATE1 = new RegExp(DATEW.source, 'i');
const ACTION = /\b(?:i will|i'll|we will|we'll|you will|you'll|going to|need to|needs to|have to|has to|should|must|let's|let us|please|send|share|email|call|follow up|schedule|book|arrange|prepare|deliver|confirm|check|review|quote|proposal|introduce|connect|visit|meet)\b|سأرسل|سنرسل|يجب|موعد|نرسل|اتصل/i;
const HOTW = /\b(?:urgent|asap|ready to|sign|order|purchase|buy|budget approved|this month|immediately|contract|deposit|confirm)\b/i;
const COLDW = /\b(?:not interested|no budget|maybe later|maybe next year|just looking|not now|too expensive|no need)\b/i;

// Speech comes without punctuation, so split on full stops and on the line breaks between utterances
const sentences = (t: string) => t.split(/(?<=[.!?؟])\s+|\n+/).map(s => s.trim()).filter(s => s.split(/\s+/).length >= 3).map(s => s[0].toUpperCase() + s.slice(1));

export function localSummary(text: string, c: Partial<Contact> | null, dur: number, myName = ''): Summary {
  const ss = sentences(text), words = text.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
  const freq: Record<string, number> = {};
  for(const w of words) if(w.length > 3 && !STOP.has(w) && !/\d/.test(w) && !DATE1.test(w)) freq[w] = (freq[w] || 0) + 1;
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  const score = (x: string) => { const ws = x.toLowerCase().match(/[\p{L}\p{N}']+/gu) || []; let s = ws.reduce((a, w) => a + (freq[w] || 0), 0) / Math.sqrt(ws.length + 1); if(x.match(AMOUNT)) s += 3; if(x.match(DATEW)) s += 2; return s; };
  const ranked = ss.map((x, i) => [x, score(x), i] as const).sort((a, b) => b[1] - a[1]);
  const points = ranked.slice(0, Math.min(5, Math.max(2, Math.ceil(ss.length / 4)))).sort((a, b) => a[2] - b[2]).map(r => r[0]);
  const actions = [...new Set(ss.filter(x => ACTION.test(x)))].slice(0, 6);
  const amounts = [...new Set((text.match(AMOUNT) || []).map(x => x.trim()))].slice(0, 6);
  const dates = [...new Set((text.match(DATEW) || []).map(x => x.trim().toLowerCase()))].slice(0, 6);
  const topics = top.slice(0, 5).map(t => t[0]);
  const rating: Rating = COLDW.test(text) ? 'cold' : (HOTW.test(text) || (amounts.length && dates.length)) ? 'hot' : 'warm';
  const mins = Math.max(1, Math.round(dur / 60));
  const who = c?.name ? c.name + (c.org ? ' (' + c.org + ')' : '') : 'a contact';
  const summary = (dur ? mins + '-minute conversation' : 'Notes') + ' with ' + who + (c?.event ? ' at ' + c.event : '') + (topics.length ? ', mainly about ' + topics.slice(0, 3).join(', ') : '') + '.' +
    (amounts.length ? ' Figures mentioned: ' + amounts.slice(0, 3).join(', ') + '.' : '') + (dates.length ? ' Timing: ' + dates.slice(0, 3).join(', ') + '.' : '');
  const first = (c?.name || '').split(' ')[0];
  const followup = 'Hi ' + (first || 'there') + ', thanks for your time' + (c?.event ? ' at ' + c.event : '') + '. A quick recap of what we discussed:\n' + points.slice(0, 3).map(k => '• ' + k).join('\n') +
    (actions.length ? '\n\nNext steps:\n' + actions.slice(0, 3).map(a => '• ' + a).join('\n') : '') + '\n\nBest regards,\n' + myName;
  return {title: 'Meeting with ' + (c?.name || 'contact'), summary, points, actions, amounts, dates, topics, rating, followup};
}

export const summaryText = (s: Summary) => [s.title, s.summary, s.points.length && 'Key points:\n' + s.points.map(k => '• ' + k).join('\n'), s.actions.length && 'Action items:\n' + s.actions.map(a => '• ' + a).join('\n')].filter(Boolean).join('\n\n');
