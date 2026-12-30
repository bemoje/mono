import ts from 'typescript'

type ShownImport = ts.ImportDeclaration & { moduleSpecifier: ts.StringLiteral }

/**
 * The import of what an example shows: the only one by a relative path, as an
 * example imports everything else as a user does.
 */
export function shownImportOf(example: ts.SourceFile): ShownImport | undefined {
  return example.statements.find((statement): statement is ShownImport => {
    return (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text.startsWith('.')
    )
  })
}
