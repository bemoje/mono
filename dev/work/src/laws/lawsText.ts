import type { Law } from './lawBook'
import type { LawBook } from './lawBook'
import { standingLaws } from './lawBook'
import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'

/** The file of the laws as text, from the root of the checkout. Made, never written by hand. */
export const LAWS_TEXT_FILE = WORK_APP_PATHS.laws

const MADE_NOTICE = `<!-- Made from ${WORK_APP_PATHS.lawBook} by the site (yarn work serve) or by yarn work laws: edit that, not this. -->`

const DOUBT_PARAGRAPHS = [
  'A law is in doubt when its check cannot be shown today. In doubt, an `IRREVERSIBLE` law is kept, and the owner is asked.',
  'A `COSTLY` or `UNTIDY` law in doubt: go by judgment, say so, and record it (`yarn work event law-doubted`).',
] as const

/** One law as Markdown: its sentence and severity, each situation with why and what to check, then what a breach breaks. */
export function markdownOfLaw(law: Law, whens: LawBook['whens']): string {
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

/**
 * The laws as text for Claude, for the project's instructions and a sub agent's context: what to do when a law is in
 * doubt, then the standing laws by number. Of each, what a reader needs to keep it: what it says, where it holds and
 * why, what to look at today, what a breach breaks. When it was made and how it is kept stay in the law book.
 */
export function standingLawsMarkdown(book: LawBook): string {
  const laws = standingLaws(book.laws).map((law) => {
    return markdownOfLaw(law, book.whens)
  })
  return [...DOUBT_PARAGRAPHS, ...laws].join('\n\n')
}

/**
 * The text of the laws' file: that it is made, then the laws. It has no heading: it stands under one of the file that
 * takes it in.
 */
export function lawsFileText(book: LawBook): string {
  return `${MADE_NOTICE}\n\n${standingLawsMarkdown(book)}\n`
}
