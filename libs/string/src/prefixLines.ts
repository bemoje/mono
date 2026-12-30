/**
 * The text with `prefix` in front of each line.
 */
export function prefixLines(text: string, prefix: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      return prefix + line
    })
    .join('\n')
}
