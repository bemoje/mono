/**
 * A match found by rexec: where it is, its named groups and the matched text.
 */
export interface RexecResult {
  index: number
  lastIndex: number
  location: [line: number, col: number]
  groups: Record<string, string>
  match: string
}
