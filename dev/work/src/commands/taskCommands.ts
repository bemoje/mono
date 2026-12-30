import type { Task } from '../tasks/tasks'

/** The lines that show a task with all its names. */
export function taskNameLines(task: Task): string[] {
  return [
    `${task.handle}: ${task.title}${task.closed ? ` (closed: ${task.closed.outcome})` : ''}`,
    `  directory: ${task.directory}`,
    `  a commit of it ends with the line: Task: ${task.handle}`,
  ]
}
