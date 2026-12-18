/** The commands of a work: open, close, find, and the path of a new paper. */
import { AlreadySettledError } from '../events/settlement'
import type { RunGit } from '../git/runGit'
import type { RecordingContext } from './recordingContext'
import type { WrittenEvent } from '../events/writtenEvent'
import type { CloseOutcome } from '../events/writtenEvent'
import type { Work } from '../works/works'
import type { WorkStage } from '../works/workStage'
import { appendEvents } from '../database/eventsTable'
import { worksNamedBy } from '../works/works'
import fs from 'node:fs'
import { moveWorkFolderToDone } from '../works/workFolders'
import { requireOneOpenWork } from '../works/works'
import path from 'node:path'
import { locatedWork } from '../works/workFolders'
import { worksOf } from '../works/works'
import { BLANK_SUBTASK_HEADING } from '../works/planSubtasks'
import { runGit } from '../git/runGit'
import { settlementOf } from '../events/settlement'
import { timestampedFileName } from '../works/workNames'
import { takeWorkNumber } from '../database/workNumbers'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/object/toError'
import { shownWork } from '../works/papers'
import { workHandle } from '../works/workNames'
import { gatherStatus } from '../status/gatherStatus'
import { owedNext } from '../works/workStage'

export type OpenWorkOptions = {
  readonly title: string
  /** The words of `--tasks`, each a number or numbers with commas: `['7', '8']`, `['7,8']`. */
  readonly tasks?: readonly string[]
}

/** The reviews a new work's definition has: none unless given. */
export type WorkReviews = { readonly claudeReview?: boolean; readonly ownerReview?: boolean }

/** The numbers of `--tasks 7 8` or `--tasks 7,8`. Throws on a word that is no whole number above zero. */
function parseSubtaskNumbers(words: readonly string[]): number[] {
  return words
    .flatMap((word) => {
      return word.split(',')
    })
    .filter(Boolean)
    .map((word) => {
      const number = Number(word)
      if (!Number.isInteger(number) || number < 1) {
        throw new Error(`--tasks takes the numbers of the plan's subtasks, not "${word}"`)
      }
      return number
    })
}

/**
 * Opens a work: takes its number, records `work-opened`, and gives the work with every name. Its papers are
 * made in its folder (`yarn work file`).
 *
 * @throws {Error} When its title names nothing.
 */
export function openWork(context: RecordingContext, options: OpenWorkOptions): Work {
  const tasks = parseSubtaskNumbers(options.tasks ?? [])
  if (!titleSlug(options.title)) {
    // Before a number is taken for it
    throw new Error(`the title "${options.title}" has no letter or digit to name the work by`)
  }
  const handle = workHandle(takeWorkNumber(context.mainCheckout), options.title)
  const written = appendEvents(context.mainCheckout, [
    {
      type: 'work-opened',
      by: context.by,
      work: handle,
      title: options.title,
      ...(tasks.length > 0 ? { tasks } : {}),
    },
  ])
  // The event just written is the work
  return worksOf(written)[0]!
}

/** Opens a work and writes its plan paper with the head to fill in: what `yarn work open` and the site's Open a work both do. */
export function openWorkWithPlan(context: RecordingContext, options: OpenWorkOptions & WorkReviews): Work {
  return writeBlankPlan(context.mainCheckout, openWork(context, options), options)
}

/**
 * Writes a new work's plan paper, the head of its definition to fill in: a line of each review given, none of one not
 * given, as a review is never the default; a subtask's line. Gives the work with it.
 */
function writeBlankPlan(mainCheckout: string, work: Work, reviews: WorkReviews): Work {
  const plan = `${work.folder}/${timestampedFileName('plan.md', Date.now())}`
  const reviewLines = [
    ...(reviews.claudeReview ? ['- Claude review: yes'] : []),
    ...(reviews.ownerReview ? ['- Owner review: yes'] : []),
  ]
  const head = [
    `# ${work.title}`,
    '',
    ...reviewLines,
    ...(reviewLines.length > 0 ? [''] : []),
    BLANK_SUBTASK_HEADING,
    '',
  ]
  fs.mkdirSync(path.join(mainCheckout, work.folder), { recursive: true })
  fs.writeFileSync(path.join(mainCheckout, plan), head.join('\n'))
  return { ...work, plan }
}

/**
 * Throws unless the one open work `word` names has done every stage of its definition: what it owes next is said.
 *
 * @throws {Error} When it is not ready to close, or `word` names no open work or several.
 */
export function requireReadyToClose(
  context: RecordingContext,
  word: string | undefined,
  run: RunGit = runGit
): void {
  const { handle } = requireOneOpenWork(worksOf(context.events), word)
  // No laws: they decide nothing of a work's stage, and a broken law book does not stop this
  const status = gatherStatus(context.mainCheckout, { run, laws: [] }).works.find((one) => {
    return one.work.handle === handle
  })
  const stage: WorkStage = status?.stage ?? { kind: 'no-definition', problems: ['it is not found'] }
  if (stage.kind !== 'ready-to-close') {
    throw new Error(
      `${handle} is not done; it owes ${owedNext(stage, handle)}. yarn work close --given-up closes it all the same`
    )
  }
}

/**
 * Closes the one open work `word` names (the only open one when no word is given): records `work-closed` and,
 * inside the same write lock, moves its folder to `.work/.done/`. A move that fails takes the close back; a close
 * that fails to be written once the folder moved moves it back. Gives the work closed, where its folder is now.
 *
 * @throws {AlreadySettledError} When `word` names one work and it is closed, also by another writer at the same moment.
 * @throws {Error} When its folder cannot be moved: the work stays open.
 */
export function closeWork(context: RecordingContext, word: string | undefined, outcome: CloseOutcome): Work {
  const work = requireWorkToClose(context.events, word)
  const closedAt = recordCloseAndMoveFolder(context, work, { word, outcome })
  return locatedWork(context.mainCheckout, { ...work, closed: { at: closedAt, outcome } })
}

/** Records `work-closed` of `work` and moves its folder, both or neither. Gives when it was closed. */
function recordCloseAndMoveFolder(
  context: RecordingContext,
  work: Work,
  asked: { readonly word: string | undefined; readonly outcome: CloseOutcome }
): string {
  const moves: (() => void)[] = []
  try {
    const event = { type: 'work-closed', by: context.by, work: work.handle, outcome: asked.outcome } as const
    const [written] = appendEvents(context.mainCheckout, [event], {
      check: (held) => {
        requireWorkToClose(held, asked.word)
      },
      whenWritten: () => {
        moves.push(moveWorkFolderToDone(context.mainCheckout, work))
      },
    })
    // One event was given, so one is written
    return written!.at
  } catch (error) {
    for (const moveBack of moves) {
      moveBack()
    }
    throw toError(error)
  }
}

/**
 * The open work `word` names, to close.
 *
 * @throws {AlreadySettledError} When `word` names one work and it is closed.
 * @throws {Error} When it names no open work, or several (`requireOneOpenWork`).
 */
function requireWorkToClose(events: readonly WrittenEvent[], word: string | undefined): Work {
  const works = worksOf(events)
  const [only, ...others] = word === undefined ? [] : worksNamedBy(works, word)
  const closing =
    only && others.length === 0
      ? events.find((event) => {
          return event.type === 'work-closed' && event.work === only.handle
        })
      : undefined
  if (closing) {
    throw new AlreadySettledError(`${closing.work} was closed before`, settlementOf(closing))
  }
  return requireOneOpenWork(works, word)
}

/** A work with all its names, as the lines `open`, `close` and `find` print. */
export function workNameLines(work: Work): string[] {
  return [
    `${work.handle}: ${work.title}${work.closed ? ` (closed: ${work.closed.outcome})` : ''}`,
    `  folder: ${work.folder}`,
    ...(work.design ? [`  design: ${work.design}`] : []),
    ...(work.plan ? [`  plan: ${work.plan}`] : []),
    `  a commit of it ends with the line: Work: ${work.handle}`,
    `  a sub agent's brief begins with the line: Work: ${work.handle}.<role>`,
  ]
}

/** The works `word` names, closed ones too; with no word, the open ones. A design or plan that is hidden is left out. */
export function shownWorksNamedBy(
  context: RecordingContext,
  word: string | undefined,
  run: RunGit = runGit
): Work[] {
  const works = worksOf(context.events).map((work) => {
    return shownWork(context.mainCheckout, work, run)
  })
  if (word !== undefined) {
    return worksNamedBy(works, word)
  }
  return works.filter((work) => {
    return !work.closed
  })
}

/**
 * The path of a new paper of a work, from the main checkout: its folders made, not the file, its name stamped with
 * the time so that the papers sort in the order made.
 *
 * @param asked.now - Milliseconds since 1970.
 */
export function makePaperFolderAndPath(
  context: RecordingContext,
  asked: { readonly name: string; readonly work?: string; readonly now?: number }
): string {
  const { folder } = locatedWork(context.mainCheckout, requireOneOpenWork(worksOf(context.events), asked.work))
  fs.mkdirSync(path.join(context.mainCheckout, folder), { recursive: true })
  return `${folder}/${timestampedFileName(asked.name, asked.now ?? Date.now())}`
}
