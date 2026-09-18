/** Simple XOR obfuscation so tokens are not stored as plain text in localStorage. Not a substitute for httpOnly cookies. */
const OBFUSCATION_KEY = 'psm-secure-storage';

function transform(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i++) {
    result += String.fromCharCode(value.charCodeAt(i) ^ OBFUSCATION_KEY.charCodeAt(i % OBFUSCATION_KEY.length));
  }
  return result;
}

export function obfuscate(value: string): string {
  return btoa(transform(value));
}

export function deobfuscate(value: string): string {
  return transform(atob(value));
}
