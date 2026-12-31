/** Set in the environment of a gate's script: a run of steps then marks each in its output instead of naming it. */
export const STEP_MARKS_VARIABLE = 'DEVKIT_STEP_MARKS'

const MARK_START = '\u001B]step;'
const MARK_END = '\u0007'

/** What a run of steps says of one: that it started, with how long it may run, or how it ended. */
export type StepMark =
  | { readonly step: string; readonly state: 'started'; readonly limitMs: number }
  | { readonly step: string; readonly state: 'passed' | 'failed'; readonly seconds: number }

/** The text of a mark in the output of a gate's script. */
export function stepMarkText(mark: StepMark): string {
  return `${MARK_START}${JSON.stringify(mark)}${MARK_END}`
}

/** A line of a gate's script split at its mark: what was printed before it, and the mark when there is one. */
export function readStepMark(line: string): { readonly printed: string; readonly mark?: StepMark } {
  const start = line.indexOf(MARK_START)
  const end = line.indexOf(MARK_END, start)
  if (start === -1 || end === -1) {
    return { printed: line }
  }
  // The cast holds because a mark is written only as a mark's text above
  const mark = JSON.parse(line.slice(start + MARK_START.length, end)) as StepMark
  return { printed: line.slice(0, start), mark }
}
