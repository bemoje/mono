import { parseCode } from './parseCode'
import { shownImportOf } from './shownImportOf'
import ts from 'typescript'

/**
 * The program that runs an example: what it shows is imported as a user does,
 * and the value of its last expression is printed, unless it is `undefined`.
 */
export function exampleProgramOf(text: string, specifier: string): string {
  const example = parseCode(text)
  const shown = shownImportOf(example)
  const last = example.statements.at(-1)
  const from = shown?.moduleSpecifier
  const head = from ? `${text.slice(0, from.getStart())}'${specifier}'` : ''
  const rest = from?.getEnd() ?? 0
  if (!last || !ts.isExpressionStatement(last)) {
    return head + text.slice(rest)
  }
  const printed = [
    `const valueOfExample = ${last.expression.getText()}`,
    'if (valueOfExample !== undefined) console.log(valueOfExample)',
  ].join('\n')
  return head + text.slice(rest, last.getStart()) + printed + text.slice(last.getEnd())
}
