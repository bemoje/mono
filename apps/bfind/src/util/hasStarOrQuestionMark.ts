// Windows forbids both in a name, so a glob with one is no text of a path.
// No other character counts: names have brackets
const STAR_OR_QUESTION_MARK = /[*?]/

/** Whether a glob given without an option is read as `--glob` reads it, and not found anywhere in the path. */
export function hasStarOrQuestionMark(glob: string): boolean {
  return STAR_OR_QUESTION_MARK.test(glob)
}
