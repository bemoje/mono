import { EXAMPLE_LINK } from './EXAMPLE_LINK'
import { declaredNamesOf } from './declaredNamesOf'
import { parseCode } from './parseCode'
import { tsDocOf } from './tsDocOf'
import ts from 'typescript'

/**
 * The text of a file with the link to the example of an export: the import of
 * the example file, and a tag at the end of the TSDoc of the export. Whichever
 * of the two is there stays as it is.
 *
 * @throws {Error} When the file declares no such export.
 */
export function withExampleLink(
  text: string,
  link: {
    name: string
    /** The path of the example file from the file, without its extension. */
    specifier: string
  }
): string {
  return withImport(withTag(text, link.name), link.specifier)
}

function withTag(text: string, name: string): string {
  const declaration = parseCode(text).statements.find((statement) => {
    return declaredNamesOf(statement).includes(name)
  })
  if (!declaration) {
    throw new Error(`The file declares no "${name}", so its example has nothing to be linked from.`)
  }
  const tsdoc = tsDocOf(declaration)
  if (tsdoc?.getText().includes(EXAMPLE_LINK)) {
    return text
  }
  if (tsdoc) {
    return text.slice(0, tsdoc.getStart()) + endWithTag(tsdoc.getText()) + text.slice(tsdoc.getEnd())
  }
  const start = declaration.getStart()
  // A directive has to stay right above the declaration
  const lineComments = /(?:(?<![^\n])\/\/[^\n]*\n)*$/.exec(text.slice(0, start))![0]
  const at = start - lineComments.length
  return `${text.slice(0, at)}/**\n * ${EXAMPLE_LINK}\n */\n${text.slice(at)}`
}

function endWithTag(tsdoc: string): string {
  const unclosed = tsdoc.slice(0, -'*/'.length).replace(/(?:\n\s*\*)*\s*$/, '')
  const opened = unclosed.includes('\n') ? unclosed : unclosed.replace(/^\/\*\*\s*/, '/**\n * ')
  const hasTags = /^\s*\*\s*@/m.test(opened)
  return `${opened}${hasTags ? '' : '\n *'}\n * ${EXAMPLE_LINK}\n */`
}

function withImport(text: string, specifier: string): string {
  const imports = parseCode(text).statements.filter(ts.isImportDeclaration)
  const isImported = imports.some(({ moduleSpecifier }) => {
    return ts.isStringLiteral(moduleSpecifier) && moduleSpecifier.text === specifier
  })
  if (isImported) {
    return text
  }
  const statement = `import type * as example from '${specifier}'\n`
  const last = imports.at(-1)
  if (!last) {
    return `${statement}\n${text}`
  }
  const at = text.indexOf('\n', last.getEnd()) + 1
  return text.slice(0, at) + statement + text.slice(at)
}
