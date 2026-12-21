import type { TodoTest } from './internal/TodoTest'
import fs from 'fs-extra'
import { todoTestsOf } from './internal/todoTestsOf'

/**
 * The tests of the files that are only named (`todoTestsOf`): a subtask owes each, and the tests subtask of its work
 * fills it in.
 *
 * @param files - Test files, from the current working directory. One that is not there is skipped.
 */
export async function findTodoTests(files: readonly string[]): Promise<TodoTest[]> {
  const found = await Promise.all(
    files.map(async (filepath) => {
      return (await fs.pathExists(filepath)) ? todoTestsOf(filepath, await fs.readFile(filepath, 'utf8')) : []
    })
  )
  return found.flat()
}
