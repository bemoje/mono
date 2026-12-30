import type { TSESTree } from '@typescript-eslint/utils'

/**
 * A comment of a file, as the rules about comments ask for it. Line comments
 * that follow each other, each alone on its line, are one comment.
 */
export type Comment = {
  kind: 'line' | 'block' | 'tsdoc'
  /** Alone on its lines, the last on a line of code, or before code. */
  place: 'own-line' | 'trailing' | 'inside'
  range: [from: number, to: number]
  /** Counted from 1. */
  lines: [first: number, last: number]
  /** The text by line, without the marks that make it a comment. */
  content: string[]
  /** What a tool reads from it, with the reason given after two dashes. */
  directive?: { name: string; rules: string[]; reason?: string }
  /**
   * What it is about: what starts on the next line, or for a trailing comment
   * what ends on its line.
   */
  on?: TSESTree.Node
  /** The innermost node around it. */
  within: TSESTree.Node
}
