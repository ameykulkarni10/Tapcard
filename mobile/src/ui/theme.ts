import { useColorScheme } from 'react-native';
import { useApp } from '../lib/store';

export const OR = '#ff5b1f';
const light = { bg: '#f2f2f0', surf: '#ffffff', ink: '#111111', mute: '#6b6b69', line: '#e6e6e2', field: '#f6f6f4', dark: '#111111', onDark: '#ffffff', or: OR, orSoft: '#fff3ee', danger: '#c92a2a', ok: '#2fb36d' };
const dark: typeof light = { bg: '#0c0c0d', surf: '#18181a', ink: '#f2f2f0', mute: '#9a9a98', line: '#2a2a2d', field: '#121214', dark: '#232326', onDark: '#ffffff', or: OR, orSoft: '#2a1408', danger: '#ff6b6b', ok: '#2fb36d' };
export type Colors = typeof light;

export function useColors(): Colors & { isDark: boolean } {
  const sys = useColorScheme();
  const mode = useApp(s => s.prefs.mode);
  const isDark = mode === 'dark' || (mode === 'auto' && sys === 'dark');
  return { ...(isDark ? dark : light), isDark };
}

export const F = { r: 'Inter_400Regular', m: 'Inter_500Medium', sb: 'Inter_600SemiBold', b: 'Inter_700Bold', xb: 'Inter_800ExtraBold' };
