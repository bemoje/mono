/**
 * The task of a plan that some words name, as `holdsUp` of a question does: by exactly one number after `task`
 * (`task 12`), or, with no number, by holding the whole title of exactly one task, in any case. Words that name
 * several tasks (`tasks 1 and 2`) name none.
 */

/** A task of a plan, as far as words can name it. */
type NamedTask = { readonly n: number; readonly title: string }

const TASK_NUMBERS_PATTERN = /\btasks?:?\s+(\d+(?:\s*(?:,|and|or|to|-)\s*\d+)*)/gi
const NUMBER_OR_RANGE_PATTERN = /(\d+)(?:\s*(?:to|-)\s*(\d+))?/g
/** A range longer than this is no range of a plan's tasks: its two ends are taken alone. */
const LONGEST_TASK_RANGE = 1000

/** The numbers of `3` or `3 to 5`: 3, 4, 5. */
function numbersInRange(from: number, to: number): number[] {
  return to > from && to - from <= LONGEST_TASK_RANGE
    ? Array.from({ length: to - from + 1 }, (_, index) => {
        return from + index
      })
    : [from, to]
}

/** Every task number `words` say after `task` or `tasks`, each once, a range's whole. */
function taskNumbersIn(words: string): Set<number> {
  return new Set(
    [...words.matchAll(TASK_NUMBERS_PATTERN)].flatMap((match) => {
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

/** The one task of `tasks` that `words` name, by the rule above; none when they name none or several. */
export function taskNamedIn(words: string, tasks: readonly NamedTask[]): number | undefined {
  const numbers = [...taskNumbersIn(words)]
  if (numbers.length > 0) {
    const isInPlan = tasks.some((task) => {
      return task.n === numbers[0]
    })
    return numbers.length === 1 && isInPlan ? numbers[0] : undefined
  }
  const held = tasks.filter((task) => {
    return containsWholeWords(words, task.title)
  })
  return held.length === 1 ? held[0]?.n : undefined
}
