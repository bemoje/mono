import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { findTodoTests } from '@bemoje/monorepo/findTodoTests'
import { testFilesOfRepo } from '@bemoje/monorepo/testFilesOfRepo'

/**
 * The command `todo-tests`: fails while a test file of the repo (`testFilesOfRepo`) holds a test that is only named
 * (`findTodoTests`), and prints each.
 *
 * @throws {CheckFailedError} Naming how many there are.
 */
export async function todoTestsAction({ logger }: RunContextOf<DevkitCommands['todo-tests']>): Promise<void> {
  const found = await findTodoTests(await testFilesOfRepo())
  for (const todo of found) {
    logger.error(`${todo.filepath}:${todo.line}: ${todo.name}`)
  }
  if (found.length > 0) {
    throw new CheckFailedError(
      `${found.length} test(s) are it.todo: fill them in, as the tests subtask of a work does`
    )
  }
}
