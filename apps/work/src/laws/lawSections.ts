/**
 * The laws as text: the section CLAUDE.md holds between two marker lines, with the situations the laws name, and the
 * same text for a sub agent's context. What is outside the marker lines is the file's own and stays as it is.
 */
import type { Law } from './Law'
import type { LawBook } from './Law'
import { standingLaws } from './Law'

/** The file that holds the section, relative to the repository. */
export const LAWS_FILE = 'CLAUDE.md'
export const LAWS_BEGIN =
  '<!-- ---- made from apps/work/src/repo/lawBook.ts by yarn work law-sections: edit that, not this ---- -->'
export const LAWS_END = '<!-- ---- end of what apps/work/src/repo/lawBook.ts makes ---- -->'

function keptBy(law: Law): string {
  const { by, through } = law.enforced
  if (by === 'reader') {
    return 'the reader'
  }
  return `${by === 'reminder' ? 'a reminder' : 'a refusal'} (${through})`
}

/** One law as Markdown: its sentence and severity, then its situations, its consequence and how it is kept. */
export function lawMarkdown(law: Law): string {
  return [
    `**LAW-${law.number}. ${law.law}** \`${law.severity}\``,
    '',
    ...law.when.map((one) => {
      return `- When \`${one.when}\`: ${one.reason} Check: ${one.check}`
    }),
    ...law.unless.map((one) => {
      return `- Unless \`${one.when}\`${one.reason ? `: ${one.reason}` : ''}`
    }),
    `- If broken: ${law.consequence}`,
    `- Kept by: ${keptBy(law)}`,
  ].join('\n')
}

/** The standing laws as Markdown, then the situations they name. */
export function lawsSection(book: LawBook): string {
  const standing = standingLaws(book.laws)
  const named = new Set(
    standing.flatMap((law) => {
      return [...law.when, ...law.unless].map((one) => {
        return one.when
      })
    })
  )
  const situations = Object.entries(book.whens)
    .filter(([when]) => {
      return named.has(when)
    })
    .map(([when, spec]) => {
      return `- \`${when}\`: ${spec.what} Seen by: ${spec.seenBy}.`
    })
  return [standing.map(lawMarkdown).join('\n\n'), '', 'The situations named above:', '', ...situations].join('\n')
}

/**
 * `text` with what is between the two marker lines replaced by `section`.
 *
 * @throws {Error} When a marker line is missing or the end comes first: a section is never appended.
 */
export function withLawsSection(text: string, section: string): string {
  const begin = text.indexOf(LAWS_BEGIN)
  const end = text.indexOf(LAWS_END)
  if (begin === -1) {
    throw new Error(`${LAWS_FILE} lacks the line ${LAWS_BEGIN}`)
  }
  if (end === -1) {
    throw new Error(`${LAWS_FILE} lacks the line ${LAWS_END}`)
  }
  if (end < begin) {
    throw new Error(`${LAWS_FILE} has the line ${LAWS_END} before the line ${LAWS_BEGIN}`)
  }
  return `${text.slice(0, begin)}${LAWS_BEGIN}\n\n${section}\n\n${LAWS_END}${text.slice(end + LAWS_END.length)}`
}

/** The standing laws as plain text for a sub agent's context. */
export function lawsForSubAgent(book: LawBook): string {
  return `The laws of this repository (CLAUDE.md has the same; use one only as LAW-1 says):\n\n${lawsSection(book)}`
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
  return JSON.stringify({
    hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext: lawsForSubAgent(book) },
  })
}
