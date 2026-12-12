/**
 * The laws as text for Claude (README, "Laws"): the file `.claude/laws.md`, which CLAUDE.md takes in, and the same
 * text for a sub agent's context. Only the standing laws, and of each what a reader needs to keep it: what it says,
 * where it holds and why, what to look at today, what a breach breaks. When it was made and how it is kept stay in
 * the law book.
 */
import type { Law } from './Law'
import type { LawBook } from './Law'
import { standingLaws } from './Law'

/** The file of the laws as text, from the root of the checkout. Made, never written by hand. */
export const LAWS_FILE = '.claude/laws.md'

const MADE_NOTICE =
  '<!-- Made from .claude/laws.json by the site (yarn work serve) or by yarn work laws: edit that, not this. -->'

const WHEN_IN_DOUBT = [
  'A law is in doubt when its check cannot be shown today. In doubt, an `IRREVERSIBLE` law is kept, and the owner is asked.',
  'A `COSTLY` or `UNTIDY` law in doubt: go by judgment, say so, and record it (`yarn work event law-doubted`).',
]

/** One law as Markdown: its sentence and severity, each situation with why and what to check, then what a breach breaks. */
export function lawMarkdown(law: Law, whens: LawBook['whens']): string {
  const covers = (when: string) => {
    return whens[when]?.what ?? ''
  }
  return [
    `**LAW-${law.number}. ${law.law}** \`${law.severity}\``,
    '',
    ...law.when.flatMap((one) => {
      return [`- When \`${one.when}\`: ${covers(one.when)}`, `  - Why: ${one.reason}`, `  - Check: ${one.check}`]
    }),
    ...law.unless.flatMap((one) => {
      return [`- Unless \`${one.when}\`: ${covers(one.when)}`, ...(one.reason ? [`  - Why: ${one.reason}`] : [])]
    }),
    `- If broken: ${law.consequence}`,
  ].join('\n')
}

/** What to do when a law is in doubt, then the standing laws by number. */
function lawsBody(book: LawBook): string {
  const laws = standingLaws(book.laws).map((law) => {
    return lawMarkdown(law, book.whens)
  })
  return [...WHEN_IN_DOUBT, ...laws].join('\n\n')
}

/** The text of `.claude/laws.md`: that it is made, then the laws. It has no heading: it stands under one of CLAUDE.md. */
export function lawsText(book: LawBook): string {
  return `${MADE_NOTICE}\n\n${lawsBody(book)}\n`
}

/**
 * What the SubagentStart hook prints for the hook's input (parsed JSON): the JSON that adds the laws to the sub
 * agent's context, or nothing for one of Claude Code's own small agents (an empty or missing `agent_type`).
 */
export function subAgentHookAnswer(input: unknown, book: LawBook): string {
  const type =
    typeof input === 'object' && input !== null ? (input as { agent_type?: unknown }).agent_type : undefined
  if (typeof type !== 'string' || !type) {
    return ''
  }
  const laws = `The laws of this repository (CLAUDE.md has the same; use one only as LAW-1 says):\n\n${lawsBody(book)}`
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext: laws } })
}
