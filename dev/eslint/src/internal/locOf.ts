import type { Comment } from './Comment'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/** Where a comment is, so that a directive above it reaches its report. */
export function locOf(sourceCode: Readonly<TSESLint.SourceCode>, comment: Comment): TSESTree.SourceLocation {
  const [from, to] = comment.range
  return { start: sourceCode.getLocFromIndex(from), end: sourceCode.getLocFromIndex(to) }
}
