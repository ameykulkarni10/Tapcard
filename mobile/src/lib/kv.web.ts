export const kv = { getItemSync: (k: string) => globalThis.localStorage?.getItem(k) ?? null, setItemSync: (k: string, v: string) => { globalThis.localStorage?.setItem(k, v); } };
