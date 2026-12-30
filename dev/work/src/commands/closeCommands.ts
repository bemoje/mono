import { AlreadySettledError } from '../events/settlement'
import type { CloseOutcome } from '../events/writtenEvent'
import type { NewEvent } from '../events/writtenEvent'
import type { RecordingContext } from './recordingContext'
import type { RunGit } from '../git/runGit'
import type { Work } from '../works/works'
import type { WorkOrTask } from '../works/workOrTask'
import type { WorkStage } from '../works/workStage'
import type { WrittenEvent } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { gatherStatus } from '../status/gatherStatus'
import { hasBranch } from '../git/branches'
import { located } from '../works/workDirectories'
import { moveDirectoryToDone } from '../works/workDirectories'
import { namedBy } from '../works/workOrTask'
import { owedNext } from '../works/workStage'
import { readEvents } from '../database/eventsTable'
import { requireOneOpenWorkOrTask } from '../works/requireOneOpenWorkOrTask'
import { runGit } from '../git/runGit'
import { settlementOf } from '../events/settlement'
import { taskNameLines } from './taskCommands'
import { tasksOf } from '../tasks/tasks'
import { toError } from '@bemoje/fn/toError'
import { workNameLines } from './workCommands'
import { worksOf } from '../works/works'

/**
 * Throws unless the open work or task `name` names may close as done.
 *
 * @throws Saying what it owes, and that `--given-up` closes it all the same; or when `name` names no open work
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
 * Why the open work or task `name` names may not close as done, and its handle; none when it may. A work whose branch is
 * there may not: it is closed by landing. One with no branch may once every subtask of its definition is done, a task
 * when no agent of it runs and its newest commit has a gate pass.
 *
 * @throws When `name` names no open work or task, or several.
 */
export function closeRefusalOf(
  context: RecordingContext,
  name: string | undefined,
  run: RunGit = runGit
): { readonly handle: string; readonly why: string } | undefined {
  const { handle, kind } = requireToClose(context.events, name)
  if (kind === 'work' && hasBranch(context.mainCheckout, handle, run)) {
    return { handle, why: `its branch is there, and yarn work land ${handle} lands it and closes it` }
  }
  // No laws: they decide nothing of a close, and a broken law book does not
  // stop this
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

function workCloseRefusal(stage: WorkStage | undefined, handle: string): string | undefined {
  if (stage?.kind === 'ready-to-land') {
    return undefined
  }
  return `it owes ${stage ? owedNext(stage, handle) : 'a definition: it is not found'}`
}

/**
 * Closes the open work or task that is asked for (the only open one when no name is given): records its close and,
 * inside the same write lock, moves its directory among the closed ones. A move that fails takes the close back; a close
 * that fails to be written once the directory moved moves it back. Gives it closed, where its directory is now.
 *
 * @throws When the one named is closed, also by another writer at the same moment.
 * @throws When its directory cannot be moved: it stays open.
 */
export function closeWorkOrTask(
  context: RecordingContext,
  asked: { readonly name: string | undefined; readonly outcome: CloseOutcome }
): WorkOrTask {
  const item = requireToClose(context.events, asked.name)
  const closedAt = recordCloseAndMoveDirectory(context, item, asked)
  const closed = { closed: { at: closedAt, outcome: asked.outcome } }
  return located(context.mainCheckout, { ...item, ...closed })
}

/** Closes the open work `handle`, as above, by the events there are now. */
export function closeWork(context: RecordingContext, handle: string, outcome: CloseOutcome): Work {
  const now = { ...context, events: readEvents(context.mainCheckout) }
  // The cast holds because the handle of a work names no task
  return closeWorkOrTask(now, { name: handle, outcome }) as Work
}

// Both or neither. Gives when it was closed.
function recordCloseAndMoveDirectory(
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
        moves.push(moveDirectoryToDone(context.mainCheckout, item))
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
  return requireOneOpenWorkOrTask(events, name)
}

/** The works and tasks `word` names, closed ones too; with no word, the open ones. Each where its directory is now. */
export function shownNamedBy(context: RecordingContext, word: string | undefined): WorkOrTask[] {
  const items = [...worksOf(context.events), ...tasksOf(context.events)].map((item) => {
    return located<WorkOrTask>(context.mainCheckout, item)
  })
  if (word !== undefined) {
    return namedBy(items, word)
  }
  return items.filter((item) => {
    return !item.closed
  })
}

/** The lines that show a work or a task with all its names. */
export function nameLinesOf(item: WorkOrTask): string[] {
  return item.kind === 'work' ? workNameLines(item) : taskNameLines(item)
}
