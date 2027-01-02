// Windows forbids both in a name, so a bare word with one is no text of a path.
// No other character counts: names have brackets
const STAR_OR_QUESTION_MARK = /[*?]/

/** Whether a bare word of a search is read as `--glob` reads it, and not found anywhere in the path. */
export function hasStarOrQuestionMark(bareWord: string): boolean {
  return STAR_OR_QUESTION_MARK.test(bareWord)
}
