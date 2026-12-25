import React from 'react';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

// The Tappio mark: a titanium card being tapped, with an orange tap dot and ripples.
export function Logo({ size = 40 }: { size?: number }){
  return <Svg width={size} height={size} viewBox="0 0 512 512">
    <Defs>
      <LinearGradient id="ti" x1="0" y1="0" x2="1" y2=".45">
        <Stop offset="0" stopColor="#cfd2d7" /><Stop offset=".2" stopColor="#f8f9fb" /><Stop offset=".42" stopColor="#b3b6bc" />
        <Stop offset=".62" stopColor="#f0f2f5" /><Stop offset=".82" stopColor="#9fa3aa" /><Stop offset="1" stopColor="#e2e4e8" />
      </LinearGradient>
      <RadialGradient id="or" cx=".35" cy=".3" r=".8"><Stop offset="0" stopColor="#ffa070" /><Stop offset=".5" stopColor="#ff5b1f" /><Stop offset="1" stopColor="#e03a00" /></RadialGradient>
      <LinearGradient id="bg" x1="0" y1="0" x2=".6" y2="1"><Stop offset="0" stopColor="#202024" /><Stop offset="1" stopColor="#09090a" /></LinearGradient>
      <RadialGradient id="glow" cx=".72" cy=".3" r=".5"><Stop offset="0" stopColor="#ff5b1f" stopOpacity=".35" /><Stop offset="1" stopColor="#ff5b1f" stopOpacity="0" /></RadialGradient>
      <ClipPath id="sq"><Rect width="512" height="512" rx="118" /></ClipPath>
    </Defs>
    <G clipPath="url(#sq)">
      <Rect width="512" height="512" fill="url(#bg)" />
      <Rect width="512" height="512" fill="url(#glow)" />
      <Circle cx="350" cy="178" r="96" stroke="#ff5b1f" strokeWidth={10} opacity={.45} fill="none" />
      <Circle cx="350" cy="178" r="150" stroke="#ff5b1f" strokeWidth={6} opacity={.2} fill="none" />
      <G transform="translate(-10 -14) rotate(-12 240 300) scale(1.04)">
        <Rect x="98" y="228" width="290" height="180" rx="32" fill="#000" opacity={.35} />
        <Rect x="92" y="212" width="290" height="180" rx="32" fill="url(#ti)" />
        <Rect x="126" y="252" width="50" height="38" rx="9" fill="#18181a" />
        <Rect x="126" y="336" width="132" height="16" rx="8" fill="#18181a" />
      </G>
      <Circle cx="350" cy="178" r="46" fill="url(#or)" />
      <Circle cx="336" cy="162" r="12" fill="#fff" opacity={.35} />
    </G>
  </Svg>;
}
