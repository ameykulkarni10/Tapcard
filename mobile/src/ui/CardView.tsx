// Card faces used across the app. All designs are drawn by LiveCard.
import React from 'react';
import { Card } from '../lib/core';
import { LiveCard, Tilt } from './cards/LiveCard';
export { QrBack as QrFace } from './cards/Stage';

export function CardFace({ p, compact, lang, live, look }: { p: Partial<Card>; compact?: boolean; lang?: 'en' | 'ar'; live?: boolean; look?: Tilt }){
  return <LiveCard p={p} compact={compact} lang={lang} live={live} tilt={look} />;
}
