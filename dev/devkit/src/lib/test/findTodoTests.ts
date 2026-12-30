import type { TodoTest } from './TodoTest'
import fs from 'fs-extra'
import { todoTestsOf } from './todoTestsOf'

/**
 * The tests of the files that are only named (`todoTestsOf`): a subtask owes each, and the tests subtask of its work
 * fills it in.
 */
export async function findTodoTests(
  /** Test files, from the current working directory. One that is not there is skipped. */
  files: readonly string[]
): Promise<TodoTest[]> {
  const found = await Promise.all(
    files.map(async (filepath) => {
      return (await fs.pathExists(filepath)) ? todoTestsOf(filepath, await fs.readFile(filepath, 'utf8')) : []
    })
  )
  return found.flat()
}
