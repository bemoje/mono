import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadRepoGlobs } from '../lib/repoGlobs'
import ts from 'typescript'

/** A test that is only named: `it.todo('...')`, `test.todo('...')`, `describe.todo('...')`. */
export type TodoTest = { readonly filepath: string; readonly line: number; readonly name: string }

/** The functions of vitest whose `.todo` names a test that has no body yet. */
const TEST_FUNCTIONS: ReadonlySet<string> = new Set(['it', 'test', 'describe'])

/** The command `todo-tests`: `findTodoTests` for every test file of the repo (`tests.files` of `loadRepoGlobs`). */
export async function todoTestsAction(ctx: RunContextOf<DevkitCommands['todo-tests']>): Promise<void> {
  const { tests } = await loadRepoGlobs()
  await findTodoTests(await expandGlobs(tests.files, { root: getRepoRootDirpath() }), ctx)
}

/**
 * Fails while a test file holds a test that is only named, and prints each: a subtask owes it, and the tests
 * subtask of its work fills it in. Read from the syntax of the file, so a text that holds `it.todo(` is no such test.
 *
 * @param files - Test files, from the current working directory. One that is not there is skipped.
 * @throws {CheckFailedError} Naming how many there are.
 */
export async function findTodoTests(files: readonly string[], { logger }: RunContextAny): Promise<void> {
  const found = (
    await Promise.all(
      files.map(async (filepath) => {
        return (await fs.pathExists(filepath)) ? todoTestsOf(filepath, await fs.readFile(filepath, 'utf8')) : []
      })
    )
  ).flat()
  for (const todo of found) {
    logger.error(`${todo.filepath}:${todo.line}: ${todo.name}`)
  }
  if (found.length > 0) {
    throw new CheckFailedError(
      `${found.length} test(s) are it.todo: fill them in, as the tests subtask of a work does`
    )
  }
}

/** The tests of a file's text that are only named, in the order they stand. */
export function todoTestsOf(filepath: string, text: string): TodoTest[] {
  const source = ts.createSourceFile(filepath, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  const found: TodoTest[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && isTodoCallee(node.expression)) {
      const [first] = node.arguments
      const name = first && ts.isStringLiteralLike(first) ? first.text : first ? first.getText(source) : ''
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
      found.push({ filepath, line: line + 1, name })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

/** Whether a callee is `<a test function>.todo`, also through modifiers: `it.concurrent.todo`. */
function isTodoCallee(callee: ts.Expression): boolean {
  if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== 'todo') {
    return false
  }
  let root: ts.Expression = callee.expression
  while (ts.isPropertyAccessExpression(root)) {
    root = root.expression
  }
  return ts.isIdentifier(root) && TEST_FUNCTIONS.has(root.text)
}
