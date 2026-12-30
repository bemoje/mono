import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { AST_TOKEN_TYPES } from '@typescript-eslint/utils'
import type { Comment } from './Comment'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { directiveOf } from './directiveOf'

type SourceCode = Readonly<TSESLint.SourceCode>

const BLANK_LINE = /\n[^\S\n]*\n/

// Each rule about comments asks for those of the same file
const known = new WeakMap<SourceCode, readonly Comment[]>()

/** The comments of a file, in their order; of a component, only of its scripts. */
export function commentsOf(sourceCode: SourceCode): readonly Comment[] {
  const comments = known.get(sourceCode) ?? readComments(sourceCode)
  known.set(sourceCode, comments)
  return comments
}

function readComments(sourceCode: SourceCode): Comment[] {
  const comments: Comment[] = []
  for (const token of sourceCode.getAllComments()) {
    // The first line of a script that names its program comes as a comment
    if (token.type !== AST_TOKEN_TYPES.Line && token.type !== AST_TOKEN_TYPES.Block) {
      continue
    }
    const comment = commentOf(sourceCode, token)
    const previous = comments.at(-1)
    if (previous && continues(previous, comment)) {
      comments[comments.length - 1] = joined(previous, comment)
    } else {
      comments.push(comment)
    }
  }
  return comments
}

function commentOf(sourceCode: SourceCode, token: TSESTree.Comment): Comment {
  const kind = kindOf(token)
  const place = placeOf(sourceCode, token)
  const content = contentOf(kind, token.value)
  const directive = directiveOf(kind, content.join('\n'))
  const on = place === 'trailing' ? nodeEndingBefore(sourceCode, token) : nodeStartingAfter(sourceCode, token)
  return {
    kind,
    place,
    range: [token.range[0], token.range[1]],
    lines: [token.loc.start.line, token.loc.end.line],
    content,
    ...(directive && { directive }),
    ...(on && { on }),
    within: sourceCode.getNodeByRangeIndex(token.range[0]) ?? sourceCode.ast,
  }
}

function kindOf(token: TSESTree.Comment): Comment['kind'] {
  if (token.type === AST_TOKEN_TYPES.Line) {
    return 'line'
  }
  return /^\*(?!\*)/.test(token.value) ? 'tsdoc' : 'block'
}

function placeOf(sourceCode: SourceCode, { loc }: TSESTree.Comment): Comment['place'] {
  const before = sourceCode.lines[loc.start.line - 1]!.slice(0, loc.start.column)
  const after = sourceCode.lines[loc.end.line - 1]!.slice(loc.end.column)
  if (after.trim()) {
    return 'inside'
  }
  return before.trim() ? 'trailing' : 'own-line'
}

function contentOf(kind: Comment['kind'], value: string): string[] {
  const text = kind === 'tsdoc' ? value.slice(1) : value
  return text.split(/\r?\n/).map((line, index) => {
    const unmarked = index === 0 ? line : line.replace(/^\s*\*/, '')
    return unmarked.replace(/^ /, '').trimEnd()
  })
}

function continues(previous: Comment, comment: Comment): boolean {
  const isPlainLine = ({ kind, place, directive }: Comment) => {
    return kind === 'line' && place === 'own-line' && !directive
  }
  return isPlainLine(previous) && isPlainLine(comment) && comment.lines[0] === previous.lines[1] + 1
}

function joined(first: Comment, second: Comment): Comment {
  return {
    ...second,
    range: [first.range[0], second.range[1]],
    lines: [first.lines[0], second.lines[1]],
    content: [...first.content, ...second.content],
    within: first.within,
  }
}

function nodeStartingAfter(sourceCode: SourceCode, comment: TSESTree.Comment): TSESTree.Node | undefined {
  const next = sourceCode.getTokenAfter(comment, {
    includeComments: true,
    filter: (token) => {
      return token.type !== AST_TOKEN_TYPES.Line
    },
  })
  if (!next || next.type === AST_TOKEN_TYPES.Block) {
    return undefined
  }
  if (BLANK_LINE.test(sourceCode.text.slice(comment.range[1], next.range[0]))) {
    return undefined
  }
  const afterSeparator = /^[|&]$/.test(next.value) ? sourceCode.getTokenAfter(next) : null
  return (
    nodeStartingWith(sourceCode, next) ??
    (afterSeparator ? nodeStartingWith(sourceCode, afterSeparator) : undefined)
  )
}

function nodeStartingWith(sourceCode: SourceCode, token: TSESTree.Token): TSESTree.Node | undefined {
  const start = token.range[0]
  const innermost = sourceCode.getNodeByRangeIndex(start)
  if (innermost?.range[0] === start && innermost.type !== AST_NODE_TYPES.Decorator) {
    return outermost(innermost, (node) => {
      return node.range[0] === start
    })
  }
  return token.value === '@' ? decoratedAt(sourceCode, start) : undefined
}

function decoratedAt(sourceCode: SourceCode, start: number): TSESTree.Node | undefined {
  const innermost = sourceCode.getNodeByRangeIndex(start)
  if (innermost?.type === AST_NODE_TYPES.Decorator) {
    return outermost(innermost.parent, ({ type }) => {
      return type === AST_NODE_TYPES.ExportNamedDeclaration || type === AST_NODE_TYPES.ExportDefaultDeclaration
    })
  }
  // An exported declaration does not hold the decorators before its export
  return sourceCode.ast.body.find((statement) => {
    return statement.range[1] > start
  })
}

function nodeEndingBefore(sourceCode: SourceCode, comment: TSESTree.Comment): TSESTree.Node | undefined {
  const last = sourceCode.getTokenBefore(comment, {
    filter: (token) => {
      return token.value !== ',' && token.value !== ';'
    },
  })
  const innermost = last && sourceCode.getNodeByRangeIndex(last.range[0])
  const endsBefore = (node: TSESTree.Node) => {
    return node.range[1] <= comment.range[0]
  }
  return innermost && endsBefore(innermost) ? outermost(innermost, endsBefore) : undefined
}

function outermost(node: TSESTree.Node, isStillIt: (node: TSESTree.Node) => boolean): TSESTree.Node {
  const { parent } = node
  return parent && parent.type !== AST_NODE_TYPES.Program && isStillIt(parent)
    ? outermost(parent, isStillIt)
    : node
}
