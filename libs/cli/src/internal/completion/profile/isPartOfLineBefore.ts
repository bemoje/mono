/**
 * Whether what is before a line is not whole without it, as an `if` of bash whose body it is the first of. Blank lines
 * and comments between do not count.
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
