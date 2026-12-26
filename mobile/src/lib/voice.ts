// Where voice notes live: one audio file per lead, in the app's own folder on the phone.
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

export const voiceDir = () => new Directory(Paths.document, 'voice');
export const voiceFile = (id: string) => new File(Paths.document, 'voice', id + '.m4a');
export function deleteVoice(id: string){ if(Platform.OS === 'web') return; try{ const f = voiceFile(id); if(f.exists) f.delete(); }catch(e){} }
