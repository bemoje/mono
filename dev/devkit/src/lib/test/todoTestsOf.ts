import type { TodoTest } from './TodoTest'
import ts from 'typescript'

// The functions of vitest that can name a test that has no body yet
const TEST_FUNCTIONS: ReadonlySet<string> = new Set(['it', 'test', 'describe'])

/**
 * The tests of a file's text that are only named, in the order they stand. Read from the syntax of the file, so a text
 * that holds `it.todo(` is no such test.
 */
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

// Whether a callee marks a test function as todo, also through modifiers, such
// as the one that runs tests at once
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
