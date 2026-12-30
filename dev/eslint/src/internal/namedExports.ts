import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { moduleExportName } from './moduleExportName'

/**
 * The named exports of a module, in the order they are written: each name with the node that exports it (the export
 * declaration, or the specifier of `export { a }`). A name that is exported more than once is there once for each time:
 * the overloads of a function, a value and a type of the same name. Not named exports: `export default`,
 * `export { a as default }` and `export * from`; `export * as ns from 'mod'` gives the one name after `as`.
 */
export function namedExports(
  program: TSESTree.Program,
  sourceCode: Readonly<TSESLint.SourceCode>
): { name: string; node: TSESTree.Node }[] {
  return program.body.flatMap((statement): { name: string; node: TSESTree.Node }[] => {
    if (statement.type === AST_NODE_TYPES.ExportNamedDeclaration) {
      if (statement.declaration) {
        // The names that the declaration binds in the module: a function's name
        // and not its parameters, every name of a destructuring, the first name
        // of `namespace A.B`
        const moduleScope = sourceCode.getScope(statement)
        return sourceCode
          .getDeclaredVariables(statement.declaration)
          .filter((variable) => {
            return variable.scope === moduleScope
          })
          .map((variable) => {
            return { name: variable.name, node: statement }
          })
      }
      return statement.specifiers
        .map((specifier) => {
          return { name: moduleExportName(specifier.exported), node: specifier }
        })
        .filter((named) => {
          return named.name !== 'default'
        })
    }
    return statement.type === AST_NODE_TYPES.ExportAllDeclaration && statement.exported
      ? [{ name: moduleExportName(statement.exported), node: statement }]
      : []
  })
}
