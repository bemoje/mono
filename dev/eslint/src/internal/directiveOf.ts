import type { Comment } from './Comment'

const ESLINT = /^(eslint(?:-env|-enable|-disable(?:(?:-next)?-line)?)?|globals?|exported)(?=\s|$)(.*)$/s
const ESLINT_IN_LINE_COMMENT = /^(eslint-disable(?:-next)?-line)(?=\s|$)(.*)$/s
const TYPESCRIPT = /^\/?\s*(@ts-(?:expect-error|ignore|nocheck|check))\b(.*)$/s
const TRIPLE_SLASH = /^\/\s*<(reference|amd-module|amd-dependency)\b(.*)$/s
const TEST_READS = /^(@reads)\b(.*)$/s

const PATTERNS: Readonly<Record<Comment['kind'], RegExp[]>> = {
  line: [ESLINT_IN_LINE_COMMENT, TYPESCRIPT, TRIPLE_SLASH, TEST_READS],
  block: [ESLINT, TYPESCRIPT],
  tsdoc: [TYPESCRIPT],
}

/** What a tool reads from the text of a comment, if any does. */
export function directiveOf(kind: Comment['kind'], text: string): Comment['directive'] {
  for (const pattern of PATTERNS[kind]) {
    const [, name, rest] = pattern.exec(text.trim()) ?? []
    if (name !== undefined && rest !== undefined) {
      const [rules = '', ...afterDashes] = rest.split(/\s-{2,}\s/)
      // TypeScript reads nothing after the name: all of it is for a reader
      const reason = name.startsWith('@ts-') ? rest.replace(/^[\s:-]+/, '') : afterDashes.join(' -- ')
      return {
        name,
        rules: name.startsWith('eslint-') ? (rules.match(/[^\s,]+/g) ?? []) : [],
        ...(reason.trim() && { reason: reason.trim() }),
      }
    }
  }
  return undefined
}
