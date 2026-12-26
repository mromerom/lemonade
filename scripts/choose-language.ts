/**
 * The app reads the chosen language from localStorage when it starts
 * (src/languages/index.ts). Node has no localStorage, so this gives it one
 * holding the language named on the command line. Import it before anything
 * from src/.
 */
const code = process.argv[2];
if (!code) throw new Error('Name the language to check: scripts/check-language.ts <code>');

const stored: Record<string, string> = { 'lemonade:language': code };
globalThis.localStorage = {
  getItem: (key: string) => stored[key] ?? null,
  setItem: (key: string, value: string) => void (stored[key] = value),
  removeItem: (key: string) => void delete stored[key],
  clear: () => Object.keys(stored).forEach((k) => delete stored[k]),
  key: (i: number) => Object.keys(stored)[i] ?? null,
  get length() {
    return Object.keys(stored).length;
  },
};

export {};
