/**
 * The lines of the recorded order (`order-set`), each matched to the piece it names and to the task of that piece's
 * plan it names, so that a line a plan already has is not listed again as what comes next.
 *
 * - A line names a piece by its short name `w-N` or its handle, not inside a path or a longer name: the first one that
 *   is a piece counts.
 * - It names a task of that piece's plan, or, when it names no piece, of the plan of the piece the order was recorded
 *   with: by exactly one number after `task` (`w-2 task 12: ...`); a line that names several (`tasks 1 and 2`, `task 7`
 *   beside `tasks 6 and 17`) is about the piece, not one task. With no number, by holding the whole title of exactly
 *   one task, in any case.
 * - A line matched to a task is in the plan, done or not, and so is one that names several tasks of the plan by number
 *   when all of them are done (`tasks 3 to 5` counts 4 too); the others are Up next. The site and the text status both
 *   take the order from `recordedOrder`.
 */
import type { PieceTask } from './pieceTasks'
import type { WorkEvent } from '../events/workEvent'

/** A task of a plan, as far as a line can name it. */
type NamedTask = { readonly n: number; readonly title: string }

/** A task of a plan, with whether it is done. */
type TaskWithState = NamedTask & { readonly state: PieceTask['state'] }

/** A piece, as far as a line can name it. */
type NameablePiece = {
  readonly handle: string
  readonly number: number
  readonly tasks: readonly TaskWithState[]
}

/** A line of the order, with what it was matched to. */
export type OrderLine = {
  readonly text: string
  /** The piece it names, or the order's own piece when it names a task of that one's plan. */
  readonly work?: string
  /** The task of that piece's plan it names: the line is in the plan, and not Up next. */
  readonly task?: number
  /** The several tasks of that plan it names, all done: the line is in the plan, and not Up next. */
  readonly tasks?: readonly number[]
}

type OrderSet = Extract<WorkEvent, { readonly type: 'order-set' }>

/** The order last recorded. */
export type RecordedOrder = {
  /** The `order-set` that recorded it, without its list. */
  readonly set: Omit<OrderSet, 'list'>
  readonly lines: readonly OrderLine[]
  /** Its lines that name no task of a plan. */
  readonly upNext: readonly OrderLine[]
}

const PIECE_NAME_PATTERN = /(?<![\w./-])w-(\d+)((?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/gi
const TASK_NUMBERS_PATTERN = /\btasks?:?\s+(\d+(?:\s*(?:,|and|or|to|-)\s*\d+)*)/gi
const NUMBER_OR_RANGE_PATTERN = /(\d+)(?:\s*(?:to|-)\s*(\d+))?/g
/** A range longer than this is no range of a plan's tasks: its two ends are taken alone. */
const LONGEST_TASK_RANGE = 1000

/** The first piece `words` name by `w-N` or by handle. */
function firstPieceNamedIn(words: string, pieces: readonly NameablePiece[]): NameablePiece | undefined {
  for (const match of words.matchAll(PIECE_NAME_PATTERN)) {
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

/** The several tasks of `tasks` that `words` name by number, when all of them are done; none else. */
function doneTasksNamedIn(words: string, tasks: readonly TaskWithState[]): number[] | undefined {
  const numbers = [...taskNumbersIn(words)]
  const isAllDone = numbers.every((n) => {
    return tasks.some((task) => {
      return task.n === n && task.state === 'done'
    })
  })
  return numbers.length > 1 && isAllDone ? numbers : undefined
}

/** The order's lines, each matched to its piece and task; `work` is the piece the order was recorded with. */
function matchOrderLines(
  list: readonly string[],
  context: { readonly work?: string; readonly pieces: readonly NameablePiece[] }
): OrderLine[] {
  const ownPiece = context.pieces.find((piece) => {
    return piece.handle === context.work
  })
  return list.map((text) => {
    const named = firstPieceNamedIn(text, context.pieces)
    const piece = named ?? ownPiece
    const task = piece ? taskNamedIn(text, piece.tasks) : undefined
    const tasks = piece && task === undefined ? doneTasksNamedIn(text, piece.tasks) : undefined
    const pieceOfLine = named ?? (task === undefined && !tasks ? undefined : ownPiece)
    return {
      text,
      ...(pieceOfLine ? { work: pieceOfLine.handle } : {}),
      ...(task === undefined ? {} : { task }),
      ...(tasks ? { tasks } : {}),
    }
  })
}

/** The order last recorded in `events`, its lines matched to the pieces as the status gives them, and Up next. */
export function recordedOrder(
  events: readonly WorkEvent[],
  pieces: readonly { readonly piece: Omit<NameablePiece, 'tasks'>; readonly tasks: readonly TaskWithState[] }[]
): RecordedOrder | undefined {
  const set = events.findLast((event): event is OrderSet => {
    return event.type === 'order-set'
  })
  if (!set) {
    return undefined
  }
  const { list, ...recorded } = set
  const nameablePieces = pieces.map(({ piece, tasks }) => {
    return { handle: piece.handle, number: piece.number, tasks }
  })
  const lines = matchOrderLines(list, { ...(set.work ? { work: set.work } : {}), pieces: nameablePieces })
  return {
    set: recorded,
    lines,
    upNext: lines.filter((line) => {
      return line.task === undefined && !line.tasks
    }),
  }
}
