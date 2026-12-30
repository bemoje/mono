import ts from 'typescript'

/** The names that a statement declares: none for one that declares nothing. */
export function declaredNamesOf(statement: ts.Statement): string[] {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map(({ name }) => {
      return name.getText()
    })
  }
  const { name } = statement as ts.DeclarationStatement
  return name ? [name.getText()] : []
}
