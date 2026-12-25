/** A count with its noun, `1 file` or `2 files`: for a noun that takes an `s`. */
export function countOf(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}
