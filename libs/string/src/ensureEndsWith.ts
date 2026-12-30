/**
 * The text as it is when it ends with `suffix`, otherwise with `suffix` appended to it.
 */
export function ensureEndsWith(text: string, suffix: string): string {
  return text.endsWith(suffix) ? text : text + suffix
}
