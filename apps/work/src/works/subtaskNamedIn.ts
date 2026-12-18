/**
 * The subtask of a work that some words name, as `holdsUp` of a question does: by exactly one number after `subtask`
 * (`subtask 12`, or an old question's `task 12`), or, with no number, by holding the whole title of exactly one
 * subtask, in any case. Words that name several subtasks (`subtasks 1 and 2`) name none.
 */
import { OLD_SUBTASK_WORD } from './oldForms'

/** A subtask of a work, as far as words can name it. */
type NamedSubtask = { readonly n: number; readonly title: string }

const SUBTASK_NUMBERS_PATTERN = new RegExp(
  String.raw`\b(?:subtasks?|${OLD_SUBTASK_WORD}):?\s+(\d+(?:\s*(?:,|and|or|to|-)\s*\d+)*)`,
  'gi'
)
const NUMBER_OR_RANGE_PATTERN = /(\d+)(?:\s*(?:to|-)\s*(\d+))?/g
/** A range longer than this is no range of a work's subtasks: its two ends are taken alone. */
const LONGEST_SUBTASK_RANGE = 1000

/** The numbers of `3` or `3 to 5`: 3, 4, 5. */
function numbersInRange(from: number, to: number): number[] {
  return to > from && to - from <= LONGEST_SUBTASK_RANGE
    ? Array.from({ length: to - from + 1 }, (_, index) => {
        return from + index
      })
    : [from, to]
}

/** Every subtask number `words` say after `subtask` or `subtasks`, each once, a range's whole. */
function subtaskNumbersIn(words: string): Set<number> {
  return new Set(
    [...words.matchAll(SUBTASK_NUMBERS_PATTERN)].flatMap((match) => {
      return [...(match[1] ?? '').matchAll(NUMBER_OR_RANGE_PATTERN)].flatMap(([, from, to]) => {
        return numbersInRange(Number(from), Number(to ?? from))
      })
    })
  )
}

/** Whether `words` hold `title` whole: not as a part of a longer word. */
function containsWholeWords(words: string, title: string): boolean {
  const [haystack, needle] = [words.toLowerCase(), title.trim().toLowerCase()]
  if (!needle) {
    return false
  }
  const isWordChar = (char: string | undefined) => {
    return char !== undefined && /[\p{L}\p{N}_]/u.test(char)
  }
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
    if (!isWordChar(haystack[at - 1]) && !isWordChar(haystack[at + needle.length])) {
      return true
    }
  }
  return false
}

/** The one subtask of `subtasks` that `words` name, by the rule above; none when they name none or several. */
export function subtaskNamedIn(words: string, subtasks: readonly NamedSubtask[]): number | undefined {
  const numbers = [...subtaskNumbersIn(words)]
  if (numbers.length > 0) {
    const isInPlan = subtasks.some((subtask) => {
      return subtask.n === numbers[0]
    })
    return numbers.length === 1 && isInPlan ? numbers[0] : undefined
  }
  const held = subtasks.filter((subtask) => {
    return containsWholeWords(words, subtask.title)
  })
  return held.length === 1 ? held[0]?.n : undefined
}
