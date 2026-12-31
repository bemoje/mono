import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { moduleExportName } from './internal/moduleExportName'

type Options = { write?: string[]; remove?: string[] }

const FS_MODULES = new Set(['fs', 'fs/promises', 'fs-extra', 'node:fs', 'node:fs/promises'])

// What a module of fs holds that is itself such a module
const WHOLE_MODULES = new Set(['default', 'promises'])

const FIRST = [0] as const
const SECOND = [1] as const
const BOTH = [0, 1] as const

// Which arguments are the paths, by the name without its ending for the
// synchronous form
const REMOVED_PATHS = new Map([
  ...named(FIRST, ['emptyDir', 'emptydir', 'remove', 'rm', 'rmdir', 'unlink']),
  ...named(BOTH, ['move', 'rename']),
])
const WRITTEN_PATHS = new Map([
  ...named(FIRST, ['appendFile', 'chmod', 'chown', 'createFile', 'createWriteStream', 'ensureDir', 'ensureFile']),
  ...named(FIRST, ['lchmod', 'lchown', 'lutimes', 'mkdir', 'mkdirp', 'mkdirs', 'open', 'outputFile']),
  ...named(FIRST, ['outputJSON', 'outputJson', 'truncate', 'utimes', 'writeFile', 'writeJSON', 'writeJson']),
  ...named(SECOND, ['copy', 'copyFile', 'cp', 'createLink', 'createSymlink', 'ensureLink', 'ensureSymlink']),
  ...named(SECOND, ['link', 'symlink']),
])

/**
 * Require the path of every call that writes or removes through node's file system modules or `fs-extra` to come
 * straight from a function that checks it, which the options name: called in place, or in a `const` above. The path of a
 * temp directory that is made there and then needs no check. A function is known by what the file imports, whatever it is
 * called there, and one that is handed on without a call is reported too.
 */
export const noUncheckedFsWrites = createRule<[Options], 'handed-on' | 'unchecked-path'>({
  name: 'no-unchecked-fs-writes',
  meta: {
    docs: { description: 'Require the path of what is written or removed to come from a function that checks it' },
    messages: {
      'handed-on':
        "'{{name}}' is not called here, so the path it gets is not seen: call it, with a path straight from {{checks}}.",
      'unchecked-path':
        "'{{name}}' writes or removes whatever its path leads to: give it a path straight from {{checks}}.",
    },
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          write: { type: 'array', items: { type: 'string' } },
          remove: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  create(context, [{ write = [], remove = [] }]) {
    const { sourceCode } = context

    const reportUnchecked = ({ node, name }: FsUse) => {
      const baseName = name.replace(/Sync$/, '')
      const removed = REMOVED_PATHS.get(baseName)
      const paths = removed ?? WRITTEN_PATHS.get(baseName)
      if (!paths || node.parent?.type === AST_NODE_TYPES.TSTypeQuery) {
        return
      }
      const checks = [...(removed ? [] : write), ...remove, 'mkdtemp']
      const data = { name, checks: checks.join(' or ') }
      const call = callOf(node)
      if (!call) {
        context.report({ node, messageId: 'handed-on', data })
        return
      }
      const isChecked = paths.every((index) => {
        return isFrom(sourceCode, call.arguments[index], checks)
      })
      if (!isChecked && !(baseName === 'open' && isOpenedToRead(call))) {
        context.report({ node: call, messageId: 'unchecked-path', data })
      }
    }

    return {
      ImportDeclaration(node) {
        if (!FS_MODULES.has(node.source.value)) {
          return
        }
        for (const specifier of node.specifiers) {
          for (const { references } of sourceCode.getDeclaredVariables(specifier)) {
            references
              .flatMap(({ identifier }) => {
                return usesOf(identifier, importedName(specifier))
              })
              .forEach(reportUnchecked)
          }
        }
      },
    }
  },
})

// Where a function of fs stands in the code, and its name in fs
type FsUse = { node: TSESTree.Node; name: string }

function named(paths: readonly number[], names: readonly string[]): [string, readonly number[]][] {
  return names.map((name) => {
    return [name, paths]
  })
}

function importedName(specifier: TSESTree.ImportClause): string {
  return specifier.type === AST_NODE_TYPES.ImportSpecifier ? moduleExportName(specifier.imported) : 'default'
}

// What is used of fs where a name of the file stands for it: the function
// itself, a member of the module, or the members it is taken apart into
function usesOf(node: TSESTree.Node, name: string): FsUse[] {
  if (!WHOLE_MODULES.has(name)) {
    return [{ node, name }]
  }
  const { parent } = node
  if (parent?.type === AST_NODE_TYPES.MemberExpression && parent.object === node) {
    const member = ASTUtils.getPropertyName(parent)
    return member === null ? [] : usesOf(parent, member)
  }
  if (parent?.type === AST_NODE_TYPES.VariableDeclarator && parent.id.type === AST_NODE_TYPES.ObjectPattern) {
    return parent.id.properties.flatMap((property) => {
      const member = property.type === AST_NODE_TYPES.Property ? ASTUtils.getPropertyName(property) : null
      return member === null ? [] : [{ node: property, name: member }]
    })
  }
  return []
}

function callOf(node: TSESTree.Node): TSESTree.CallExpression | undefined {
  const { parent } = node
  return parent?.type === AST_NODE_TYPES.CallExpression && parent.callee === node ? parent : undefined
}

// Whether a path is what one of the functions gave, in place or in a `const`
// declared above
function isFrom(
  sourceCode: Readonly<TSESLint.SourceCode>,
  path: TSESTree.Node | undefined,
  checks: readonly string[]
): boolean {
  if (path?.type === AST_NODE_TYPES.AwaitExpression) {
    return isFrom(sourceCode, path.argument, checks)
  }
  if (path?.type === AST_NODE_TYPES.CallExpression) {
    return checks.includes(calledName(path)?.replace(/^mkdtempSync$/, 'mkdtemp') ?? '')
  }
  if (path?.type !== AST_NODE_TYPES.Identifier) {
    return false
  }
  const value = constantValue(ASTUtils.findVariable(sourceCode.getScope(path), path))
  // Above it, so that two that name each other are not followed for ever
  return value ? value.range[1] <= path.range[0] && isFrom(sourceCode, value, checks) : false
}

function calledName({ callee }: TSESTree.CallExpression): string | null {
  if (callee.type === AST_NODE_TYPES.MemberExpression) {
    return ASTUtils.getPropertyName(callee)
  }
  return callee.type === AST_NODE_TYPES.Identifier ? callee.name : null
}

function constantValue(variable: TSESLint.Scope.Variable | null): TSESTree.Expression | null {
  const declarator = variable?.defs[0]?.node
  const isConstant =
    declarator?.type === AST_NODE_TYPES.VariableDeclarator &&
    declarator.parent.kind === 'const' &&
    declarator.id.type === AST_NODE_TYPES.Identifier
  return isConstant ? declarator.init : null
}

function isOpenedToRead({ arguments: [, flags] }: TSESTree.CallExpression): boolean {
  return !flags || (flags.type === AST_NODE_TYPES.Literal && flags.value === 'r')
}
