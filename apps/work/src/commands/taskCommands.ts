/** The commands of a task: open it, and its names. Its close is a work's (./closeCommands.ts). */
import type { NewEvent } from '../events/writtenEvent'
import type { RecordingContext } from './recordingContext'
import type { Task } from '../tasks/tasks'
import { appendEvents } from '../database/eventsTable'
import fs from 'node:fs'
import path from 'node:path'
import { takeNumber } from '../database/handleNumbers'
import { taskHandle } from '../works/workNames'
import { tasksOf } from '../tasks/tasks'
import { titleSlug } from '../works/workNames'

/**
 * Opens a task: takes its number, records `task-opened` with the events `alongside` makes of its handle, in one write,
 * and makes its folder. Gives the task.
 *
 * @throws {Error} When its title names nothing, or an event is of the wrong shape: none is written then.
 */
export function openTask(
  context: RecordingContext,
  asked: { readonly title: string; readonly alongside?: (handle: string) => readonly NewEvent[] }
): Task {
  if (!titleSlug(asked.title)) {
    // Before a number is taken for it
    throw new Error(`the title "${asked.title}" has no letter or digit to name the task by`)
  }
  const handle = taskHandle(takeNumber(context.mainCheckout, 'task'), asked.title)
  const opened: NewEvent = { type: 'task-opened', by: context.by, task: handle, title: asked.title }
  const written = appendEvents(context.mainCheckout, [opened, ...(asked.alongside?.(handle) ?? [])])
  // The first event written is the task's opening
  const task = tasksOf(written)[0]!
  fs.mkdirSync(path.join(context.mainCheckout, task.folder), { recursive: true })
  return task
}

/** A task with all its names, as the lines `task`, `close` and `find` print. */
export function taskNameLines(task: Task): string[] {
  return [
    `${task.handle}: ${task.title}${task.closed ? ` (closed: ${task.closed.outcome})` : ''}`,
    `  folder: ${task.folder}`,
    `  a commit of it ends with the line: Task: ${task.handle}`,
    `  a sub agent's brief begins with the line: Task: ${task.handle}`,
  ]
}
