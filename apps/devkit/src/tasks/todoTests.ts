import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `findTodoTests`: fails while a test is `it.todo`, each test file on its own. Not of `yarn precommit`: a task of a
 * piece of work ends with its tests as `it.todo`, and the tests step fills them in before `yarn prepush` passes. A
 * task of its own and not a rule of ESLint, which runs in both gates and whose record of a pass would skip in
 * `prepush` a file that passed in `precommit`.
 */
export const todoTests = defineTask({
  name: 'todo-tests',
  alias: 'tt',
  summary: 'Fail while a test is it.todo.',
  description: 'Also test.todo and describe.todo, read from the syntax of each test file.',
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).tests.files
  },
  configFiles: withTaskCode(import.meta.url, []),
  isSafeToKill: true,
  granularity: 'file',
  run: async ({ files, root, log }) => {
    const { findTodoTests } = await import('../commands/find_todo_tests')
    await findTodoTests(files, taskLogger(log), root)
  },
})
