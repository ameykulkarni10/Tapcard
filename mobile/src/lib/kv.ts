import Storage from 'expo-sqlite/kv-store';
export const kv = { getItemSync: (k: string) => Storage.getItemSync(k), setItemSync: (k: string, v: string) => Storage.setItemSync(k, v) };
