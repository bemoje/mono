/**
 * The lines of the recorded order (`order-set`), each matched to the piece it names and to the task of that piece's
 * plan it names, so that a line a plan already has is not listed again as what comes next (the owner's Q10).
 *
 * - A line names a piece by its short name `w-N` or its handle, not inside a path or a longer name: the first one that
 *   is a piece counts.
 * - It names a task of that piece's plan, or, when it names no piece, of the plan of the piece the order was recorded
 *   with: by exactly one number after `task` (`w-2 task 12: ...`); a line that names several (`tasks 1 and 2`, `task 7`
 *   beside `tasks 6 and 17`) is about the piece, not one task. With no number, by holding the whole title of exactly
 *   one task, in any case.
 * - A line matched to a task is in the plan, done or not; the others are Up next. The site and the text status both
 *   take the order from `recordedOrder`.
 */
import type { WorkEvent } from '../events/workEvents'

/** A task of a plan, as far as a line can name it. */
type NamedTask = { readonly n: number; readonly title: string }

/** A piece, as far as a line can name it. */
export type PieceToName = {
  readonly handle: string
  readonly number: number
  readonly tasks: readonly NamedTask[]
}

/** A line of the order, with what it was matched to. */
export type OrderLine = {
  readonly text: string
  /** The piece it names, or the order's own piece when it names a task of that one's plan. */
  readonly work?: string
  /** The task of that piece's plan it names: the line is in the plan, and not Up next. */
  readonly task?: number
}

type OrderSet = Extract<WorkEvent, { readonly type: 'order-set' }>

/** The order last recorded. */
export type RecordedOrder = {
  /** The `order-set` that recorded it, without its list. */
  readonly set: Omit<OrderSet, 'list'>
  readonly lines: readonly OrderLine[]
  /** Its lines that name no task of a plan (the owner's Q10). */
  readonly upNext: readonly OrderLine[]
}

const PIECE_NAME = /(?<![\w./-])w-(\d+)((?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/gi
const TASK_NUMBERS = /\btasks?:?\s+(\d+(?:\s*(?:,|and|or|to|-)\s*\d+)*)/gi

/** The first piece `words` name by `w-N` or by handle. */
function namedPiece(words: string, pieces: readonly PieceToName[]): PieceToName | undefined {
  for (const match of words.matchAll(PIECE_NAME)) {
    const piece = pieces.find((one) => {
      return one.number === Number(match[1])
    })
    const isHandleOrShortName = !match[2] || match[0].toLowerCase() === piece?.handle
    if (piece && isHandleOrShortName) {
      return piece
    }
  }
  return undefined
}

/** Every task number `words` say after `task` or `tasks`, each once. */
function taskNumbersIn(words: string): Set<number> {
  return new Set(
    [...words.matchAll(TASK_NUMBERS)].flatMap((match) => {
      return (match[1] ?? '').match(/\d+/g)?.map(Number) ?? []
    })
  )
}

/** Whether `words` hold `title` whole: not as a part of a longer word. */
function holdsWhole(words: string, title: string): boolean {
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
    return holdsWhole(words, task.title)
  })
  return held.length === 1 ? held[0]?.n : undefined
}

/** The order's lines, each matched to its piece and task; `work` is the piece the order was recorded with. */
function orderLines(
  list: readonly string[],
  context: { readonly work?: string; readonly pieces: readonly PieceToName[] }
): OrderLine[] {
  const ownPiece = context.pieces.find((piece) => {
    return piece.handle === context.work
  })
  return list.map((text) => {
    const named = namedPiece(text, context.pieces)
    const piece = named ?? ownPiece
    const task = piece ? taskNamedIn(text, piece.tasks) : undefined
    const work = named ?? (task === undefined ? undefined : ownPiece)
    return { text, ...(work ? { work: work.handle } : {}), ...(task === undefined ? {} : { task }) }
  })
}

/** The order last recorded in `events`, its lines matched to the pieces as the status gives them, and Up next. */
export function recordedOrder(
  events: readonly WorkEvent[],
  pieces: readonly { readonly piece: Omit<PieceToName, 'tasks'>; readonly tasks: readonly NamedTask[] }[]
): RecordedOrder | undefined {
  const set = events.findLast((event): event is OrderSet => {
    return event.type === 'order-set'
  })
  if (!set) {
    return undefined
  }
  const { list, ...recorded } = set
  const toName = pieces.map(({ piece, tasks }) => {
    return { handle: piece.handle, number: piece.number, tasks }
  })
  const lines = orderLines(list, { ...(set.work ? { work: set.work } : {}), pieces: toName })
  return {
    set: recorded,
    lines,
    upNext: lines.filter((line) => {
      return line.task === undefined
    }),
  }
}
