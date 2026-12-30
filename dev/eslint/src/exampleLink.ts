import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import type { Comment } from './internal/Comment'
import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'
import { namedExports } from './internal/namedExports'
import path from 'node:path'
import { relativeSpecifier } from './internal/relativeSpecifier'

const LINKED_NAME = 'example'

const LINK_TAG = '{@link example}'

const LINK = /^\s*@see\s+\{@link example\}\s*$/m

type Options = { source?: string; examples?: string; prefix?: string }

type MessageId = 'no-link' | 'no-import' | 'misplaced-link' | 'other-import' | 'shown-not-imported' | 'other-file'

/**
 * Require the example of an export to be linked in one way: the file imports
 * the example file named after it, and the TSDoc of the export links to it with
 * a `@see`, both or none. An example file imports what it shows by a relative
 * path, and everything else from a package, as a user does. The options name
 * the directory of the source, the directory of the examples beside it, and what
 * stands before the extension of an example file.
 */
export const exampleLink = createRule<[Options], MessageId>({
  name: 'example-link',
  meta: {
    docs: { description: 'Require an export and its example file to be linked in one way' },
    messages: {
      'no-link':
        'The example is imported and not linked: end the TSDoc of the export with `@see {@link example}`.',
      'no-import': 'The link leads to no example: add `{{expected}}`.',
      'misplaced-link': 'The link to the example is in the TSDoc of the export named "{{name}}", as the file is.',
      'other-import': 'A file links to the example named after it: write `{{expected}}`.',
      'shown-not-imported':
        'An example file imports what it shows, "{{name}}", by that name from its file in {{source}}/.',
      'other-file':
        'An example imports by a relative path only what it shows, "{{name}}": import anything else from its package, as a user does.',
    },
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { source: { type: 'string' }, examples: { type: 'string' }, prefix: { type: 'string' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ source: 'src', examples: 'examples', prefix: 'example' }],

  create(context, [{ source = 'src', examples = 'examples', prefix = 'example' }]) {
    const { filename, sourceCode } = context
    const basename = path.basename(filename).replace(/\.[^.]+$/, '')

    const isOnExportOfFile = ({ on }: Comment, program: TSESTree.Program) => {
      const declaration = on?.type === AST_NODE_TYPES.ExportNamedDeclaration ? on.declaration : on
      const isExported = namedExports(program, sourceCode).some(({ name }) => {
        return name === basename
      })
      const declared = declaration ? sourceCode.getDeclaredVariables(declaration) : []
      return (
        isExported &&
        declared.some(({ name }) => {
          return name === basename
        })
      )
    }

    const checkSource = (program: TSESTree.Program, workspace: string) => {
      const imports = relativeImports(program).filter((node) => {
        const isNamed = node.source.value.includes(examples)
        return isNamed && isInside(path.join(workspace, examples), targetOf(filename, node))
      })
      const links = sourceCode.text.includes(LINK_TAG) ? commentsOf(sourceCode).filter(isLink) : []
      if (imports.length === 0 && links.length === 0) {
        return
      }
      const specifier = relativeSpecifier(filename, path.join(workspace, examples, `${basename}.${prefix}`))
      const expected = `import type * as ${LINKED_NAME} from '${specifier}'`

      for (const node of imports) {
        if (!isLinkImport(node, specifier)) {
          context.report({ node, messageId: 'other-import', data: { expected } })
        } else if (links.length === 0) {
          context.report({ node, messageId: 'no-link' })
        }
      }
      for (const comment of links) {
        const loc = locOf(sourceCode, comment)
        if (imports.length === 0) {
          context.report({ loc, messageId: 'no-import', data: { expected } })
        } else if (!isOnExportOfFile(comment, program)) {
          context.report({ loc, messageId: 'misplaced-link', data: { name: basename } })
        }
      }
    }

    const checkExample = (program: TSESTree.Program, workspace: string) => {
      const name = basename.slice(0, -prefix.length - 1)
      const shown = relativeImports(program).filter((node) => {
        const target = targetOf(filename, node)
        return isInside(path.join(workspace, source), target) && path.basename(target) === name
      })
      const isShownByName = shown.some((node) => {
        return importsByName(node, name)
      })
      if (!isShownByName) {
        context.report({ node: program, messageId: 'shown-not-imported', data: { name, source } })
      }
      for (const node of relativeImports(program)) {
        if (!shown.includes(node)) {
          context.report({ node, messageId: 'other-file', data: { name } })
        }
      }
    }

    return {
      Program(program) {
        const workspaceOfSource = directoryHolding(source, filename)
        const workspaceOfExample = directoryHolding(examples, filename)
        if (workspaceOfExample !== undefined && basename.endsWith(`.${prefix}`)) {
          checkExample(program, workspaceOfExample)
        } else if (workspaceOfSource !== undefined) {
          checkSource(program, workspaceOfSource)
        }
      },
    }
  },
})

function isLink({ kind, content }: Comment): boolean {
  return kind === 'tsdoc' && LINK.test(content.join('\n'))
}

// The directory that holds the nearest directory of that name above the file
function directoryHolding(name: string, filename: string): string | undefined {
  const directories = path.dirname(path.normalize(filename)).split(path.sep)
  const at = directories.lastIndexOf(name)
  return at === -1 ? undefined : directories.slice(0, at).join(path.sep)
}

function relativeImports(program: TSESTree.Program): TSESTree.ImportDeclaration[] {
  return program.body.filter((statement): statement is TSESTree.ImportDeclaration => {
    return statement.type === AST_NODE_TYPES.ImportDeclaration && statement.source.value.startsWith('.')
  })
}

function targetOf(filename: string, node: TSESTree.ImportDeclaration): string {
  return path.resolve(path.dirname(filename), withoutExtension(node.source.value))
}

function withoutExtension(specifier: string): string {
  return specifier.replace(/\.[cm]?[jt]sx?$/, '')
}

function isInside(directory: string, target: string): boolean {
  return target.startsWith(path.resolve(directory) + path.sep)
}

function isLinkImport(node: TSESTree.ImportDeclaration, specifier: string): boolean {
  const [imported] = node.specifiers
  return (
    node.importKind === 'type' &&
    imported?.type === AST_NODE_TYPES.ImportNamespaceSpecifier &&
    imported.local.name === LINKED_NAME &&
    withoutExtension(node.source.value) === specifier
  )
}

function importsByName(node: TSESTree.ImportDeclaration, name: string): boolean {
  return node.specifiers.some((specifier) => {
    return (
      specifier.type === AST_NODE_TYPES.ImportSpecifier &&
      specifier.local.name === name &&
      specifier.imported.type === AST_NODE_TYPES.Identifier &&
      specifier.imported.name === name
    )
  })
}
