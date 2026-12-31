import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ESLintUtils } from '@typescript-eslint/utils'
import type { ParserServicesWithTypeInformation } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { rootNameOf } from './internal/rootNameOf'
import ts from 'typescript'

/**
 * Require the title of a suite of tests that is the name of an imported function or class to be read from it, so that
 * renaming it renames the suite. A function or a class as it is declared, and a `const` that is a function expression,
 * have the name they are declared by. Needs type information.
 */
export const describeByName = createRule<[], 'string'>({
  name: 'describe-by-name',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: { description: 'Require a suite to be named by the name of what it tests', requiresTypeChecking: true },
    messages: {
      string: 'Write `{{local}}.name` as the title, so that renaming "{{title}}" renames the suite.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const services = ESLintUtils.getParserServices(context)
    const localByName = new Map<string, TSESTree.Identifier>()
    return {
      ImportDeclaration(node) {
        for (const specifier of node.specifiers) {
          const name = valueImportedBy(node, specifier) && declaredNameOf(services, specifier.local)
          if (name) {
            localByName.set(name, specifier.local)
          }
        }
      },
      CallExpression(node) {
        const title = node.arguments[0]
        const text = title && rootNameOf(node.callee) === 'describe' ? textOf(title) : undefined
        const local = text === undefined ? undefined : localByName.get(text)
        if (!title || !local) {
          return
        }
        context.report({
          node: title,
          messageId: 'string',
          data: { local: local.name, title: text },
          fix: (fixer) => {
            return fixer.replaceText(title, `${local.name}.name`)
          },
        })
      },
    }
  },
})

// A type has no name to read, and a namespace is no function
function valueImportedBy(declaration: TSESTree.ImportDeclaration, specifier: TSESTree.ImportClause): boolean {
  const isValue =
    specifier.type === AST_NODE_TYPES.ImportDefaultSpecifier ||
    (specifier.type === AST_NODE_TYPES.ImportSpecifier && specifier.importKind !== 'type')
  return isValue && declaration.importKind !== 'type'
}

function declaredNameOf(
  services: ParserServicesWithTypeInformation,
  local: TSESTree.Identifier
): string | undefined {
  const imported = services.getSymbolAtLocation(local)
  if (!imported) {
    return undefined
  }
  const isAlias = (imported.flags & ts.SymbolFlags.Alias) !== 0
  const symbol = isAlias ? services.program.getTypeChecker().getAliasedSymbol(imported) : imported
  return symbol.valueDeclaration && nameOfDeclaration(symbol.valueDeclaration)
}

// What the declared thing is called at run time, where the declaration tells
// it: any other value may be called something else, as what a call makes
function nameOfDeclaration(declaration: ts.Declaration): string | undefined {
  if (ts.isFunctionDeclaration(declaration)) {
    return declaration.name?.text
  }
  if (ts.isClassDeclaration(declaration)) {
    return hasStaticName(declaration) ? undefined : declaration.name?.text
  }
  if (!ts.isVariableDeclaration(declaration) || !isConstantName(declaration)) {
    return undefined
  }
  const { initializer, name } = declaration
  if (initializer && ts.isFunctionExpression(initializer) && initializer.name) {
    return initializer.name.text
  }
  const isFunction = initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
  return isFunction ? name.getText() : undefined
}

function hasStaticName({ members }: ts.ClassDeclaration): boolean {
  return members.some((member) => {
    const isStatic = ts.getCombinedModifierFlags(member) & ts.ModifierFlags.Static
    return !!isStatic && member.name?.getText() === 'name'
  })
}

function isConstantName(declaration: ts.VariableDeclaration): boolean {
  const isConstant = ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.Const
  return !!isConstant && ts.isIdentifier(declaration.name)
}

function textOf(node: TSESTree.Node): string | undefined {
  const isPlainTemplate = node.type === AST_NODE_TYPES.TemplateLiteral && node.expressions.length === 0
  return isPlainTemplate ? (node.quasis[0]?.value.cooked ?? undefined) : literalTextOf(node)
}

function literalTextOf(node: TSESTree.Node): string | undefined {
  return node.type === AST_NODE_TYPES.Literal && typeof node.value === 'string' ? node.value : undefined
}
