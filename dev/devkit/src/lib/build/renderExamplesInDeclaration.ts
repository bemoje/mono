import { EXAMPLE_LINK } from '../examples/EXAMPLE_LINK'
import { declaredNamesOf } from '../examples/declaredNamesOf'
import { parseCode } from '../examples/parseCode'
import { tsDocOf } from '../examples/tsDocOf'

// What a bundler adds to a name that two of its files declare
const RENAMED = /\$\d+$/

/**
 * A declaration file with each example in the TSDoc that links to it, and what
 * keeps a link from its example.
 */
export function renderExamplesInDeclaration(
  declaration: string,
  /** The code of the example of an export, by the name of the export. */
  codeOf: (name: string) => string | undefined
): { text: string; problems: string[] } {
  if (!declaration.includes(EXAMPLE_LINK)) {
    return { text: declaration, problems: [] }
  }
  const problems: string[] = []
  let text = declaration
  // From the last, so that the places of the others stay
  for (const statement of [...parseCode(declaration).statements].reverse()) {
    const at = tsDocOf(statement)?.getText().indexOf(EXAMPLE_LINK) ?? -1
    if (at === -1) {
      continue
    }
    const name = declaredNamesOf(statement)[0]?.replace(RENAMED, '') ?? ''
    const code = codeOf(name)
    if (code === undefined) {
      problems.push(`The TSDoc of "${name}" links to an example, and there is no example file of that name.`)
      continue
    }
    const start = tsDocOf(statement)!.getStart() + at
    text = text.slice(0, start) + exampleTag(code) + text.slice(start + EXAMPLE_LINK.length)
  }
  if (problems.length === 0 && text.includes(EXAMPLE_LINK)) {
    problems.push('A TSDoc links to an example, and is not that of an export.')
  }
  return { text, problems }
}

function exampleTag(code: string): string {
  const lines = code.replaceAll('*/', String.raw`*\/`).split('\n')
  return ['@example', ...lines].join('\n * ').replaceAll(/ +$/gm, '')
}
