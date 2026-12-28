/**
 * The text as it is when it starts with `prefix`, otherwise with `prefix` put in front of it.
 * @example
 * ensureStartsWith('json', '.') //=> '.json'
 */
export function ensureStartsWith(text: string, prefix: string): string {
  return text.startsWith(prefix) ? text : prefix + text
}
