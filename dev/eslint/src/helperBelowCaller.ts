import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

// A statement of the file, or the overloads of a function with its body
type Unit = { statements: TSESTree.ProgramStatement[]; index: number }

// A function of the file that is not exported, and where each unit that uses it
// does so first
type Helper = { unit: Unit; id: TSESTree.Identifier; uses: Map<Unit, number> }

// One place where a helper is used, and the unit it is in
type Use = { identifier: TSESTree.Node; unit: Unit }

type SourceCode = Readonly<TSESLint.SourceCode>

const FUNCTIONS: readonly (AST_NODE_TYPES | undefined)[] = [
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]
const FUNCTIONS_AND_CLASSES = new Set<AST_NODE_TYPES | undefined>([
  ...FUNCTIONS,
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.ClassExpression,
])

const DIRECTIVE_OF_FILE =
  /^[\s*/]*(?:@(?:ts-(?:no)?check|vitest-\w+)|eslint(?:-(?:en|dis)able)?(?![-\w])|<reference)/

/**
 * Require a helper of a file, a function declaration that is not exported, to stand below a function or a class that
 * uses it, so the file reads from the top down. A function inside a constant is such a one, as a store or a table holds
 * its functions. A helper that the file itself uses as it loads, as a constant made by it, is left alone. The fix writes the file in its new order: a helper after its first caller, with the comment right
 * above it and its overloads.
 */
export const helperBelowCaller = createRule<[], 'above-caller'>({
  name: 'helper-below-caller',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: { description: 'Require a helper of a file to stand below the code that calls it' },
    messages: {
      'above-caller':
        '"{{name}}" stands above what calls it, "{{caller}}": a helper goes below, so the file reads from the top down.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context
    return {
      'Program:exit'(program) {
        const units = unitsOf(program.body)
        const helpers = helpersOf(sourceCode, units)
        const misplaced = aboveEveryUser(units, helpers)
        if (misplaced.length === 0) {
          return
        }
        const rewrite = rewriteOf(sourceCode, units, orderBelowCallers(units, helpers))
        for (const { id, uses } of misplaced) {
          const caller = [...uses.keys()].sort((a, b) => {
            return a.index - b.index
          })[0]!
          context.report({
            node: id,
            messageId: 'above-caller',
            data: { name: id.name, caller: nameOf(caller) },
            fix:
              rewrite &&
              ((fixer) => {
                return fixer.replaceTextRange(rewrite.range, rewrite.text)
              }),
          })
        }
      },
    }
  },
})

function unitsOf(statements: readonly TSESTree.ProgramStatement[]): Unit[] {
  const units: Unit[] = []
  for (const statement of statements) {
    const previous = units.at(-1)
    const name = functionNameOf(statement)
    if (previous && name !== undefined && name === functionNameOf(previous.statements[0]!)) {
      previous.statements.push(statement)
    } else {
      units.push({ statements: [statement], index: units.length })
    }
  }
  return units
}

function functionNameOf(statement: TSESTree.ProgramStatement): string | undefined {
  const declaration = declarationOf(statement)
  const isFunction =
    declaration?.type === AST_NODE_TYPES.FunctionDeclaration ||
    declaration?.type === AST_NODE_TYPES.TSDeclareFunction
  return isFunction ? declaration.id?.name : undefined
}

// What a statement declares or exports, with its export taken off
function declarationOf(statement: TSESTree.ProgramStatement) {
  const isExport =
    statement.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    statement.type === AST_NODE_TYPES.ExportDefaultDeclaration
  return isExport ? statement.declaration : statement
}

// The helpers that the rule holds: those that only functions and classes use,
// and that something beside helpers reaches
function helpersOf(sourceCode: SourceCode, units: readonly Unit[]): Helper[] {
  const helpers = units.flatMap((unit): Helper[] => {
    const declaration = unit.statements.at(-1)!
    if (declaration.type !== AST_NODE_TYPES.FunctionDeclaration || !declaration.id) {
      return []
    }
    const users = usersOf(sourceCode, declaration, units, unit)
    return users.every(isCaller) ? [{ unit, id: declaration.id, uses: firstUseByUnit(users) }] : []
  })
  return reachedFromTheRest(units, helpers)
}

// Every place where another unit uses the function, as a value and not as a
// type
function usersOf(
  sourceCode: SourceCode,
  declaration: TSESTree.FunctionDeclaration,
  units: readonly Unit[],
  own: Unit
): Use[] {
  return sourceCode
    .getDeclaredVariables(declaration)[0]!
    .references.map(({ identifier }) => {
      return { identifier, unit: unitAt(units, identifier.range[0]) }
    })
    .filter(({ identifier, unit }) => {
      return unit !== own && identifier.parent.type !== AST_NODE_TYPES.TSTypeQuery
    })
}

function firstUseByUnit(users: readonly Use[]): Map<Unit, number> {
  const uses = new Map<Unit, number>()
  for (const { identifier, unit } of users) {
    const [at] = identifier.range
    uses.set(unit, Math.min(uses.get(unit) ?? at, at))
  }
  return uses
}

function unitAt(units: readonly Unit[], position: number): Unit {
  return units.find(({ statements }) => {
    return position < statements.at(-1)!.range[1]
  })!
}

// Whether a use is in a function or a class, and not of the file as it loads
function isCaller({ identifier, unit }: Use): boolean {
  return isFunctionOrClass(unit) || (isConstant(unit) && isInFunction(identifier))
}

function isConstant({ statements }: Unit): boolean {
  return declarationOf(statements[0]!)?.type === AST_NODE_TYPES.VariableDeclaration
}

function isInFunction(node: TSESTree.Node): boolean {
  const { parent } = node
  return parent ? FUNCTIONS.includes(parent.type) || isInFunction(parent) : false
}

function isFunctionOrClass({ statements }: Unit): boolean {
  const declaration = declarationOf(statements.at(-1)!)
  if (declaration?.type === AST_NODE_TYPES.VariableDeclaration) {
    return declaration.declarations.every(({ init }) => {
      return FUNCTIONS_AND_CLASSES.has(init?.type)
    })
  }
  return FUNCTIONS_AND_CLASSES.has(declaration?.type)
}

// Helpers that only use each other are dead code, with no place to go
function reachedFromTheRest(units: readonly Unit[], helpers: readonly Helper[]): Helper[] {
  const reached = new Set(units)
  for (const { unit } of helpers) {
    reached.delete(unit)
  }
  // A set that grows while it is walked is walked to its end
  for (const user of reached) {
    for (const unit of calledBy(user, helpers)) {
      reached.add(unit)
    }
  }
  return helpers.filter(({ unit }) => {
    return reached.has(unit)
  })
}

// The helpers that a unit uses, in the order it first does
function calledBy(user: Unit, helpers: readonly Helper[]): Unit[] {
  return helpers
    .filter(({ uses }) => {
      return uses.has(user)
    })
    .sort((a, b) => {
      return a.uses.get(user)! - b.uses.get(user)!
    })
    .map(({ unit }) => {
      return unit
    })
}

function aboveEveryUser(order: readonly Unit[], helpers: readonly Helper[]): Helper[] {
  return helpers.filter(({ unit, uses }) => {
    const at = order.indexOf(unit)
    return [...uses.keys()].every((user) => {
      return order.indexOf(user) > at
    })
  })
}

// Moving a helper can leave one that it uses above it, so move until none is
function orderBelowCallers(units: readonly Unit[], helpers: readonly Helper[]): readonly Unit[] {
  const moved = new Set<Unit>()
  let order = units
  let misplaced = aboveEveryUser(order, helpers)
  while (misplaced.length > 0) {
    for (const { unit } of misplaced) {
      moved.add(unit)
    }
    order = orderMoving(units, helpers, moved)
    misplaced = aboveEveryUser(order, helpers)
  }
  return order
}

// Each unit that is moved follows the first unit that uses it, the others stay
function orderMoving(units: readonly Unit[], helpers: readonly Helper[], moved: ReadonlySet<Unit>): Unit[] {
  const order: Unit[] = []
  const place = (unit: Unit) => {
    order.push(unit)
    for (const called of calledBy(unit, helpers)) {
      if (moved.has(called) && !order.includes(called)) {
        place(called)
      }
    }
  }
  for (const unit of units) {
    if (!moved.has(unit)) {
      place(unit)
    }
  }
  return order
}

// The text from the first unit that moves to the last, in the new order: none
// where a comment of no statement stands between them, or the script of a .vue
// file ends there
function rewriteOf(
  sourceCode: SourceCode,
  units: readonly Unit[],
  order: readonly Unit[]
): { range: TSESTree.Range; text: string } | undefined {
  const isMoved = units.map((unit, at) => {
    return unit !== order[at]
  })
  const first = isMoved.indexOf(true)
  const end = isMoved.lastIndexOf(true) + 1
  const ranges = units.map((unit) => {
    return rangeWithComments(sourceCode, unit)
  })
  const gapAfter = ({ index }: Unit) => {
    return sourceCode.text.slice(ranges[index]![1], ranges[index + 1]![0])
  }
  const hasMoreThanSpace = units.slice(first, end - 1).some((unit) => {
    return gapAfter(unit).trim() !== ''
  })
  if (hasMoreThanSpace) {
    return undefined
  }
  const blankLine = sourceCode.text.includes('\r\n') ? '\r\n\r\n' : '\n\n'
  const texts = order.slice(first, end).map((unit, at, placed) => {
    const text = sourceCode.text.slice(...ranges[unit.index]!)
    const previous = placed[at - 1]
    if (!previous) {
      return text
    }
    const wasNext = previous.index + 1 === unit.index
    return `${wasNext ? gapAfter(previous) : blankLine}${text}`
  })
  return { range: [ranges[first]![0], ranges[end - 1]![1]], text: texts.join('') }
}

// A unit with the comments right above it and the one that ends its last line
function rangeWithComments(sourceCode: SourceCode, { statements }: Unit): TSESTree.Range {
  const first = statements[0]!
  const last = statements.at(-1)!
  const before = sourceCode.getTokenBefore(first)
  let [start] = first.range
  let line = first.loc.start.line
  for (const comment of sourceCode.getCommentsBefore(first).toReversed()) {
    const isApart = comment.loc.end.line < line - 1 || comment.loc.start.line === before?.loc.end.line
    if (isApart || isOfFile(sourceCode, comment)) {
      break
    }
    start = comment.range[0]
    line = comment.loc.start.line
  }
  const trailing = sourceCode.getCommentsAfter(last).findLast((comment) => {
    return comment.loc.start.line === last.loc.end.line
  })
  return [start, trailing?.range[1] ?? last.range[1]]
}

// The line that names what runs the file, or a directive that holds from where
// it stands: neither goes with the helper below it
function isOfFile(sourceCode: SourceCode, { range, value }: TSESTree.Comment): boolean {
  return sourceCode.text.slice(...range).startsWith('#!') || DIRECTIVE_OF_FILE.test(value)
}

function nameOf({ statements }: Unit): string {
  const declaration = declarationOf(statements.at(-1)!)
  const named =
    declaration?.type === AST_NODE_TYPES.VariableDeclaration ? declaration.declarations[0] : declaration
  const id = named && 'id' in named ? named.id : undefined
  return id?.type === AST_NODE_TYPES.Identifier ? id.name : 'export default'
}
