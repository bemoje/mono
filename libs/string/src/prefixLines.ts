/**
 * The text with `prefix` in front of each line.
 * @example
 * prefixLines('a\nb', '> ') //=> '> a\n> b'
 */
export function prefixLines(text: string, prefix: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      return prefix + line
    })
    .join('\n')
}
