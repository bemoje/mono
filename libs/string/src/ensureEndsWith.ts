/**
 * The text as it is when it ends with `suffix`, otherwise with `suffix` appended to it.
 * @example
 * ensureEndsWith('52', ' kg') //=> '52 kg'
 */
export function ensureEndsWith(text: string, suffix: string): string {
  return text.endsWith(suffix) ? text : text + suffix
}
