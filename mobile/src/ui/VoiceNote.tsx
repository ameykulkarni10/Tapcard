// A voice note on a lead: record a quick memo after a conversation, play it back later.
// The audio file stays in the app's own folder on the phone.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { File } from 'expo-file-system';
import { deleteVoice, voiceDir, voiceFile } from '../lib/voice';
import Svg, { Path, Rect } from 'react-native-svg';
import { Contact, fmtDur } from '../lib/core';
import { useApp } from '../lib/store';
import { tap, useToast } from './kit';
import { F, OR, useColors } from './theme';


export function VoiceNote({ k }: { k: Contact }){
  const c = useColors(), toast = useToast(), update = useApp(s => s.updateContact);
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY), rs = useAudioRecorderState(rec, 250);
  const [has, setHas] = useState(() => Platform.OS !== 'web' && voiceFile(k.id).exists);
  const [ver, setVer] = useState(0);
  const player = useAudioPlayer(has ? {uri: voiceFile(k.id).uri + '?v=' + ver} : null);
  const ps = useAudioPlayerStatus(player);
  const busy = useRef(false);
  useEffect(() => () => { if(rec.isRecording) rec.stop().catch(() => {}); }, []);
  if(Platform.OS === 'web') return null;

  const start = async () => {
    if(busy.current) return; busy.current = true;
    try{
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if(!perm.granted){ toast('Allow the microphone to record voice notes', true); return; }
      player.pause();
      await setAudioModeAsync({allowsRecording: true, playsInSilentMode: true});
      await rec.prepareToRecordAsync(); rec.record(); tap('medium');
    }catch(e: any){ toast('Could not start recording: ' + (e?.message || e), true); }
    finally{ busy.current = false; }
  };
  const stop = async () => {
    if(busy.current) return; busy.current = true;
    try{
      await rec.stop(); tap('success');
      await setAudioModeAsync({allowsRecording: false, playsInSilentMode: true});
      if(!rec.uri) throw new Error('nothing recorded');
      const d = voiceDir(); if(!d.exists) d.create();
      const out = voiceFile(k.id); if(out.exists) out.delete();
      new File(rec.uri).move(out);
      setHas(true); setVer(v => v + 1);
      update(k.id, {voice: true});
      toast('Voice note saved');
    }catch(e: any){ toast('Could not save the voice note: ' + (e?.message || e), true); }
    finally{ busy.current = false; }
  };
  const play = () => { tap(); if(ps.playing) player.pause(); else { if(ps.didJustFinish || (ps.duration && ps.currentTime >= ps.duration - .1)) player.seekTo(0); player.play(); } };
  const remove = () => { player.pause(); deleteVoice(k.id); setHas(false); update(k.id, {voice: false}); toast('Voice note deleted'); };

  const recording = rs.isRecording;
  const dur = recording ? (rs.durationMillis || 0) / 1000 : ps.duration || 0;
  const pct = !recording && ps.duration ? Math.min(1, ps.currentTime / ps.duration) : 0;
  return <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surf, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: c.line}}>
    <Pressable onPress={recording ? stop : start} accessibilityLabel={recording ? 'Stop recording' : 'Record a voice note'}
      style={({pressed}) => ({width: 48, height: 48, borderRadius: 24, backgroundColor: recording ? c.danger : OR, alignItems: 'center', justifyContent: 'center', transform: [{scale: pressed ? .94 : 1}]})}>
      <Svg width={22} height={22} viewBox="0 0 24 24">{recording
        ? <Rect x={6} y={6} width={12} height={12} rx={2} fill="#fff" />
        : <Path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v4" stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" />}</Svg>
    </Pressable>
    <View style={{flex: 1}}>
      <Text style={{color: c.ink, fontFamily: F.b, fontSize: 15}}>{recording ? 'Recording…' : has ? 'Voice note' : 'Record a voice note'}</Text>
      {recording || has
        ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6}}>
            <View style={{flex: 1, height: 4, borderRadius: 2, backgroundColor: c.line, overflow: 'hidden'}}><View style={{width: (recording ? 100 : pct * 100) + '%', height: 4, backgroundColor: recording ? c.danger : OR}} /></View>
            <Text style={{color: c.mute, fontFamily: F.m, fontSize: 12}}>{fmtDur(Math.round(dur))}</Text>
          </View>
        : <Text style={{color: c.mute, fontFamily: F.m, fontSize: 13, marginTop: 2}}>A quick memo about this person, kept on your phone</Text>}
    </View>
    {has && !recording && <>
      <Pressable onPress={play} accessibilityLabel={ps.playing ? 'Pause' : 'Play'} style={{width: 40, height: 40, borderRadius: 20, backgroundColor: c.field, alignItems: 'center', justifyContent: 'center'}}>
        <Svg width={18} height={18} viewBox="0 0 24 24">{ps.playing ? <Path d="M7 5h4v14H7zM13 5h4v14h-4z" fill={c.ink} /> : <Path d="M7 4l13 8-13 8z" fill={c.ink} />}</Svg>
      </Pressable>
      <Pressable onPress={remove} accessibilityLabel="Delete voice note" style={{width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'}}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c.mute} strokeWidth={2} strokeLinecap="round"><Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>
      </Pressable>
    </>}
  </View>;
}
