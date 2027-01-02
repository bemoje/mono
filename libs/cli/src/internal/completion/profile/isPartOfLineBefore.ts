/**
 * Whether the line at `index` belongs to the code before it, such as the first line in an `if` of bash, which would not
 * be whole without it. Blank lines and comments between the two are skipped.
 */
export function isPartOfLineBefore(lines: readonly string[], index: number, unfinished: RegExp): boolean {
  const code = lines.slice(0, index).map((line) => {
    return line.replace(/(?:^|\s)#.*/, '').replace(/[\r\n]+$/, '')
  })
  const before = code.findLast((line) => {
    return line.trim()
  })
  return before !== undefined && unfinished.test(before)
}
