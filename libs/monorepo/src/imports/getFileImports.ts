import type { ImportStatement } from '@bemoje/tscode/parseImportStatement'
import fs from 'fs-extra'
import { parseImportStatement } from '@bemoje/tscode/parseImportStatement'
import { tsExtractImports } from '@bemoje/tscode/tsExtractImports'

/**
 * An import statement together with the file it was found in.
 */
export interface FileImport {
  /** The path of the file that contains the import statement, as it was given. */
  filepath: string
  /** The parsed import statement. */
  statement: ImportStatement
}

/**
 * Reads a TypeScript file and parses its import statements.
 */
export function getFileImports(filepath: string): FileImport[] {
  const code = fs.readFileSync(filepath, 'utf8')
  return tsExtractImports(code).map(({ match }) => {
    return { filepath, statement: parseImportStatement(match) }
  })
}
