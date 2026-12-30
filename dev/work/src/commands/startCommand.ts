import type { QueuedItem } from '../queue/queuedItems'
import type { RecordingContext } from './recordingContext'
import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from '../works/workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { gatherStatus } from '../status/gatherStatus'
import { nameLinesOf } from './closeCommands'
import { owedNext } from '../works/workStage'
import { requireOneOpen } from '../works/workOrTask'
import { runGit } from '../git/runGit'
import { startHeld } from './holdCommands'
import { startQueued } from './queueCommands'
import { tasksOf } from '../tasks/tasks'
import { tieQueued } from './queueCommands'
import { waitingQueuedItems } from '../queue/queuedItems'
import { worksOf } from '../works/works'

/**
 * Starts what is asked for: ends the hold of a work or a task, or marks a queued item started, tied to the work or task
 * it became when one is given. Gives the lines that say what the lead does next.
 *
 * @throws When nothing to start is named, or several, or a work or a task that is not held, or one that became another.
 */
export function startItem(
  context: RecordingContext,
  asked: { readonly name: string; readonly as?: string },
  run: RunGit = runGit
): string[] {
  const item = requireOneToStart(context.events, asked.name)
  if (item.kind === 'queued') {
    return startOrTieQueued(context, item, asked.as)
  }
  if (asked.as !== undefined) {
    throw new Error(`--as is for a queued item: ${item.handle} is a ${item.kind} already`)
  }
  startHeld(context, item)
  return [...nameLinesOf(item), ...nextLines(context, item, run)]
}

function requireOneToStart(events: readonly WrittenEvent[], name: string): WorkOrTask | QueuedItem {
  return requireOneOpen([...worksOf(events), ...tasksOf(events), ...waitingQueuedItems(events)], name, {
    them: 'works, tasks and queued items',
    unnamed: 'no name is given',
    none: 'nothing is held or queued',
  })
}

function startOrTieQueued(context: RecordingContext, item: QueuedItem, as: string | undefined): string[] {
  if (as !== undefined) {
    const became = tieQueued(context, item, as)
    return [`${item.handle} is ${became.handle} from now on, and closes with it`]
  }
  startQueued(context, item)
  return [
    `${item.handle}: ${item.title}. Act on its start words now:`,
    `  ${item.start}`,
    `Once its work or task is open: yarn work start ${item.handle} --as <its handle>. When it becomes neither: yarn work drop ${item.handle}`,
  ]
}

function nextLines(context: RecordingContext, item: WorkOrTask, run: RunGit): string[] {
  // No laws: they decide nothing of a work's stage, and a broken law book does
  // not stop this
  const status = gatherStatus(context.mainCheckout, { run, laws: [] }).works.find((one) => {
    return one.work.handle === item.handle
  })
  return status ? [`  next: ${owedNext(status.stage, item.handle)}`] : []
}
