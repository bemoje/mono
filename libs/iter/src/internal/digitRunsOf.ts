const RUNS = /\d+|\D+/g

/** A string in its runs of digits and of what is no digit, in their order: 'file10b' is 'file', '10', 'b'. */
export function digitRunsOf(text: string): string[] {
  return text.match(RUNS) ?? []
}
