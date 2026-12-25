// Sharing files (CSV, vCard, calendar, backups) and opening backups, without any server.
import { Platform, Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';

export const safeName = (s?: string) => (s || 'contact').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') || 'contact';

export async function shareFile(name: string, content: string, mime: string, title?: string){
  if(Platform.OS === 'web'){
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], {type: mime})); a.download = name; a.click();
    return;
  }
  const f = new File(Paths.cache, name);
  try{ if(f.exists) f.delete(); }catch(e){}
  f.create(); f.write(content);
  await Sharing.shareAsync(f.uri, {mimeType: mime, dialogTitle: title || name, UTI: mime === 'text/vcard' ? 'public.vcard' : undefined});
}

export const shareText = (message: string, title?: string) => Share.share({message, title});

export async function pickText(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true});
  if(r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  if(Platform.OS === 'web') return await (await fetch(a.uri)).text();
  return await new File(a.uri).text();
}
