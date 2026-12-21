import type { LibImport } from './internal/LibImport'
import { identifiersOf } from './internal/identifiersOf'
import ts from 'typescript'

/**
 * Adds the import of each candidate that the source uses and does not have: its name stands in it as an identifier
 * of its own (`identifiersOf`), and it neither imports nor declares it. The new statements go in order of their names
 * after the last import, or at the top when there is none. The rest of the source is kept as it is.
 *
 * @param fileName - Its extension tells the script kind, .tsx or not.
 * @returns The source, and the candidates it was given.
 */
export function insertLibImports(
  source: string,
  fileName: string,
  candidates: readonly LibImport[]
): { source: string; inserted: LibImport[] } {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true)
  const { declared, used } = identifiersOf(sourceFile)
  const inserted = candidates
    .filter(({ name }) => {
      return used.has(name) && !declared.has(name)
    })
    .sort((a, b) => {
      return a.name < b.name ? -1 : 1
    })
  if (!inserted.length) {
    return { source, inserted }
  }
  const eol = source.includes('\r\n') ? '\r\n' : '\n'
  const lines = inserted.map(({ statement }) => {
    return statement
  })
  const lastImport = sourceFile.statements.findLast(ts.isImportDeclaration)
  return {
    source: lastImport
      ? insertAt(source, endOfLine(source, lastImport.end), `${eol}${lines.join(eol)}`)
      : insertAt(source, afterShebang(source), `${lines.join(eol)}${eol}${eol}`),
    inserted,
  }
}

function insertAt(source: string, offset: number, text: string): string {
  return source.slice(0, offset) + text + source.slice(offset)
}

/** The offset where the line ends, before its line break. */
function endOfLine(source: string, offset: number): number {
  const newline = source.indexOf('\n', offset)
  if (newline === -1) {
    return source.length
  }
  return source[newline - 1] === '\r' ? newline - 1 : newline
}

function afterShebang(source: string): number {
  return source.startsWith('#!') ? endOfLine(source, 0) + (source.includes('\r\n') ? 2 : 1) : 0
}
