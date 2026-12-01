// Recover UTF-8 text accidentally pasted through a Windows-1252 clipboard.
const windowsExtras = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
function byteFor(char: string): number {
  const code = char.charCodeAt(0);
  if (code >= 0x80 && code <= 0xff) return code;
  const index = windowsExtras.indexOf(char);
  return index < 0 ? -1 : index + 0x80;
}
export function repairTextEncoding(text: string): string {
  let result = text;
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    let next = '';
    for (let i = 0; i < result.length; i++) {
      const lead = byteFor(result[i]);
      const length = lead >= 0xc2 && lead <= 0xdf ? 2 : lead >= 0xe0 && lead <= 0xef ? 3 : lead >= 0xf0 && lead <= 0xf4 ? 4 : 0;
      const bytes = Array.from(result.slice(i, i + length), byteFor);
      if (length && bytes.length === length && bytes.slice(1).every(byte => byte >= 0x80 && byte <= 0xbf)) {
        try {
          next += decodeURIComponent(bytes.map(byte => '%' + byte.toString(16).padStart(2, '0')).join(''));
          i += length - 1;
          changed = true;
          continue;
        } catch { /* Keep invalid sequences unchanged. */ }
      }
      next += result[i];
    }
    result = next;
    if (!changed) break;
  }
  return result;
}
export function repairContentEncoding<T>(value: T): T {
  if (typeof value === 'string') return repairTextEncoding(value) as T;
  if (Array.isArray(value)) return value.map(repairContentEncoding) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, repairContentEncoding(item)])) as T;
  return value;
}
