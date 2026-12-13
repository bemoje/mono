import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { moduleExportName } from './internal/moduleExportName'
import { namedExports } from './internal/namedExports'
import path from 'node:path'

/**
 * Require a file to export one name. Names are counted, not statements: the overloads of a function are one name, and
 * so are a value and a type of the same name (`export const Foo` and `export type Foo`); `export { a, b }` is two
 * names, and `export { a as b }` is the name `b`. Each name after the one that stays is reported. `export * from` is
 * not counted, so an index file of re-exports is left alone. A default export is not a second name, and it is allowed
 * only as the file's named export under a second name (`export function foo` and `export default foo`), so the export
 * has one name everywhere. The one name is also the name of the file, the part of its base name before the first dot:
 * `src/foo.ts` exports `foo`; with the option `matchFilename: false`, only the names are counted.
 */
export const oneNamedExport = createRule<
  [{ matchFilename?: boolean }],
  'second-name' | 'not-the-file-name' | 'default-export'
>({
  name: 'one-named-export',
  meta: {
    docs: { description: 'Require a file to export one name, and a default export to be that one' },
    messages: {
      'second-name':
        '"{{name}}" is a second name that this file exports, beside "{{kept}}". A file exports one name: move it to a file of its own.',
      'not-the-file-name':
        'This file is named "{{filename}}" and exports "{{name}}". A file exports the name it has: rename one of them.',
      'default-export':
        'The default export of a file is its named export ("export default foo" beside "export function foo"), so that it has one name everywhere. Export it by name too, or take the default export out.',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: { matchFilename: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ matchFilename: true }],

  create(context, [{ matchFilename }]) {
    return {
      Program(program) {
        const exports = namedExports(program, context.sourceCode)
        const names = new Set(
          exports.map((named) => {
            return named.name
          })
        )
        const first = exports[0]
        if (first) {
          // The name that stays: the file's own, where the option asks for it and the file exports it, else the first
          const filename = path.basename(context.filename).replace(/\..*$/, '')
          const kept = matchFilename && names.has(filename) ? filename : first.name
          if (matchFilename && kept !== filename) {
            context.report({ data: { filename, name: kept }, messageId: 'not-the-file-name', node: first.node })
          }
          const reported = new Set([kept])
          for (const { name, node } of exports) {
            if (!reported.has(name)) {
              reported.add(name)
              context.report({ data: { kept, name }, messageId: 'second-name', node })
            }
          }
        }

        for (const node of defaultExportsOfOtherNames(program, names)) {
          context.report({ messageId: 'default-export', node })
        }
      },
    }
  },
})

/**
 * The default exports of a module that are not one of its named exports under the name `default`.
 */
function defaultExportsOfOtherNames(program: TSESTree.Program, names: Set<string>): TSESTree.Node[] {
  return program.body.flatMap((statement): TSESTree.Node[] => {
    if (statement.type === AST_NODE_TYPES.ExportDefaultDeclaration) {
      return names.has(defaultDeclarationName(statement.declaration) ?? 'default') ? [] : [statement]
    }
    if (statement.type === AST_NODE_TYPES.ExportNamedDeclaration) {
      // `export { foo as default }` of a name of the file; one from another module is that module's name
      return statement.specifiers.filter((specifier) => {
        return (
          moduleExportName(specifier.exported) === 'default' &&
          (statement.source !== null || !names.has(moduleExportName(specifier.local)))
        )
      })
    }
    return []
  })
}

/**
 * The name of the module's binding that `export default` exports: a name (`export default foo`), or that of a
 * function or a class it declares (`export default function foo() {}`).
 */
function defaultDeclarationName(
  declaration: TSESTree.ExportDefaultDeclaration['declaration']
): string | undefined {
  if (declaration.type === AST_NODE_TYPES.Identifier) {
    return declaration.name
  }
  if (
    declaration.type === AST_NODE_TYPES.FunctionDeclaration ||
    declaration.type === AST_NODE_TYPES.ClassDeclaration
  ) {
    return declaration.id?.name
  }
  return undefined
}
