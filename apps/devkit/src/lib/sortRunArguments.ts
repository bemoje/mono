import type { Task } from '@bemoje/tasks/Task'
import { defaultIgnore } from '@bemoje/tasks/defaultIgnore'
import { glob } from 'glob'

/**
 * Sorts the arguments of `dk run`: one that is the name of a task is a task to run, any other is a glob of the
 * selection (from the root, a folder too; a leading `!` excludes). Backslashes are taken for forward slashes. A task
 * given twice is run once.
 *
 * @throws {Error} When an argument is neither a task nor a glob that matches a file or folder of the root (outside
 * node_modules and .git), or when no task is named. The message names the tasks there are.
 */
export async function sortRunArguments(
  args: readonly string[],
  tasks: readonly Task[],
  root: string
): Promise<{ tasks: Task[]; selection: string[] }> {
  const byName = new Map(
    tasks.map((task) => {
      return [task.name, task]
    })
  )
  const theTasks = `The tasks are: ${tasks
    .map(({ name }) => {
      return name
    })
    .join(', ')}`
  const named: Task[] = []
  const selection: string[] = []
  for (const arg of args) {
    const task = byName.get(arg)
    if (task) {
      if (!named.includes(task)) {
        named.push(task)
      }
      continue
    }
    const pattern = arg.replaceAll('\\', '/')
    const matches = await glob(pattern.replace(/^!/, ''), { cwd: root, dot: true, ignore: [...defaultIgnore] })
    if (matches.length === 0) {
      throw new Error(`${pattern} is neither a task nor a glob that matches a file. ${theTasks}`)
    }
    selection.push(pattern)
  }
  if (named.length === 0) {
    throw new Error(`Name a task to run. ${theTasks}`)
  }
  return { tasks: named, selection }
}
