// Reads the text on a photo of a paper business card. Android only for now; elsewhere it reports unavailable.
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

const Native = Platform.OS === 'android' ? requireOptionalNativeModule<{ recognize(uri: string): Promise<string> }>('CardText') : null;

export const cardTextAvailable = !!Native;
export async function readCardText(uri: string): Promise<string> {
  if(!Native) throw new Error('Reading paper cards is not available on this device yet');
  return Native.recognize(uri);
}
