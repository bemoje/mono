/** What `close` and `find` do with a work or a task alike: the one a name names, its close, its names. */
import { AlreadySettledError } from '../events/settlement'
import type { CloseOutcome } from '../events/writtenEvent'
import type { NewEvent } from '../events/writtenEvent'
import type { RecordingContext } from './recordingContext'
import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from '../works/workOrTask'
import type { WorkStage } from '../works/workStage'
import type { WrittenEvent } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { gatherStatus } from '../status/gatherStatus'
import { locatedTask } from '../works/workFolders'
import { locatedWork } from '../works/workFolders'
import { moveFolderToDone } from '../works/workFolders'
import { namedBy } from '../works/workOrTask'
import { owedNext } from '../works/workStage'
import { requireOneOpen } from '../works/workOrTask'
import { runGit } from '../git/runGit'
import { settlementOf } from '../events/settlement'
import { shownWork } from '../works/papers'
import { taskNameLines } from './taskCommands'
import { tasksOf } from '../tasks/tasks'
import { toError } from '@bemoje/object/toError'
import { workNameLines } from './workCommands'
import { worksOf } from '../works/works'

/**
 * Throws unless the open work or task `name` names may close as done (`closeRefusalOf`).
 *
 * @throws {Error} Saying what it owes, and that `--given-up` closes it all the same; or when `name` names no open work
 *   or task, or several.
 */
export function requireMayClose(context: RecordingContext, name: string | undefined, run: RunGit = runGit): void {
  const refusal = closeRefusalOf(context, name, run)
  if (refusal) {
    throw new Error(
      `${refusal.handle} is not done: ${refusal.why}. yarn work close --given-up closes it all the same`
    )
  }
}

/**
 * Why the open work or task `name` names may not close as done, and its handle; none when it may. A work may once every
 * subtask of its definition is done, a task when no agent of it runs and its newest commit has a gate pass
 * (../status/gatherStatus.ts).
 *
 * @throws {Error} When `name` names no open work or task, or several.
 */
export function closeRefusalOf(
  context: RecordingContext,
  name: string | undefined,
  run: RunGit = runGit
): { readonly handle: string; readonly why: string } | undefined {
  const { handle, kind } = requireToClose(context.events, name)
  // No laws: they decide nothing of a close, and a broken law book does not stop this
  const facts = gatherStatus(context.mainCheckout, { run, laws: [] })
  const why =
    kind === 'work'
      ? workCloseRefusal(
          facts.works.find((one) => {
            return one.work.handle === handle
          })?.stage,
          handle
        )
      : facts.tasks.find((one) => {
          return one.task.handle === handle
        })?.closeRefusal
  return why === undefined ? undefined : { handle, why }
}

/** Why a work at `stage` may not close: what it owes; none when it is ready. */
function workCloseRefusal(stage: WorkStage | undefined, handle: string): string | undefined {
  if (stage?.kind === 'ready-to-close') {
    return undefined
  }
  return `it owes ${stage ? owedNext(stage, handle) : 'a definition: it is not found'}`
}

/**
 * Closes the open work or task `name` names (the only open one when none is given): records its close and, inside the
 * same write lock, moves its folder to `.work/.done/`. A move that fails takes the close back; a close that fails to
 * be written once the folder moved moves it back. Gives it closed, where its folder is now.
 *
 * @throws {AlreadySettledError} When `name` names one, and it is closed, also by another writer at the same moment.
 * @throws {Error} When its folder cannot be moved: it stays open.
 */
export function closeWorkOrTask(
  context: RecordingContext,
  asked: { readonly name: string | undefined; readonly outcome: CloseOutcome }
): WorkOrTask {
  const item = requireToClose(context.events, asked.name)
  const closedAt = recordCloseAndMoveFolder(context, item, asked)
  const closed = { closed: { at: closedAt, outcome: asked.outcome } }
  return item.kind === 'work'
    ? locatedWork(context.mainCheckout, { ...item, ...closed })
    : locatedTask(context.mainCheckout, { ...item, ...closed })
}

/** Records the close of `item` and moves its folder, both or neither. Gives when it was closed. */
function recordCloseAndMoveFolder(
  context: RecordingContext,
  item: WorkOrTask,
  asked: { readonly name: string | undefined; readonly outcome: CloseOutcome }
): string {
  const moves: (() => void)[] = []
  const { by } = context
  const event: NewEvent =
    item.kind === 'work'
      ? { type: 'work-closed', by, work: item.handle, outcome: asked.outcome }
      : { type: 'task-closed', by, task: item.handle, outcome: asked.outcome }
  try {
    const [written] = appendEvents(context.mainCheckout, [event], {
      check: (held) => {
        requireToClose(held, asked.name)
      },
      whenWritten: () => {
        moves.push(moveFolderToDone(context.mainCheckout, item))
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
 * The open work or task `name` names, to close.
 *
 * @throws {AlreadySettledError} When `name` names one, and it is closed.
 * @throws {Error} When it names none open, or several.
 */
function requireToClose(events: readonly WrittenEvent[], name: string | undefined): WorkOrTask {
  const items: WorkOrTask[] = [...worksOf(events), ...tasksOf(events)]
  const [only, ...others] = name === undefined ? [] : namedBy(items, name)
  const closing =
    only && others.length === 0
      ? events.find((event) => {
          return (
            (event.type === 'work-closed' && event.work === only.handle) ||
            (event.type === 'task-closed' && event.task === only.handle)
          )
        })
      : undefined
  if (closing) {
    throw new AlreadySettledError(`${only?.handle} was closed before`, settlementOf(closing))
  }
  return requireOneOpen(items, name, {
    them: 'works and tasks',
    unnamed: 'no name is given',
    none: 'no work or task is open',
  })
}

/**
 * The works and tasks `word` names, closed ones too; with no word, the open ones. Each where its folder is now, a work
 * with no design or plan that is hidden.
 */
export function shownNamedBy(
  context: RecordingContext,
  word: string | undefined,
  run: RunGit = runGit
): WorkOrTask[] {
  const items: WorkOrTask[] = [
    ...worksOf(context.events).map((work) => {
      return shownWork(context.mainCheckout, work, run)
    }),
    ...tasksOf(context.events).map((task) => {
      return locatedTask(context.mainCheckout, task)
    }),
  ]
  if (word !== undefined) {
    return namedBy(items, word)
  }
  return items.filter((item) => {
    return !item.closed
  })
}

/** A work or a task with all its names, as `close` and `find` print them. */
export function nameLinesOf(item: WorkOrTask): string[] {
  return item.kind === 'work' ? workNameLines(item) : taskNameLines(item)
}
