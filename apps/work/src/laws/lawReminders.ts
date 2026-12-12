/**
 * The laws printed at the moments they apply: the situation a type of event is, and the text of the laws that hold
 * in a situation. `yarn work event` prints it.
 */
import type { LawBook } from './Law'
import type { WorkEventType } from '../events/workEvents'
import { lawMarkdown } from './lawSections'
import { standingLaws } from './Law'

/** The situation an event of a type is: recording a doubt or a breach of a law is using one. */
export const WHEN_OF_EVENT: Partial<Record<WorkEventType, string>> = {
  'law-doubted': 'USING_A_LAW',
  'law-broken': 'USING_A_LAW',
}

/** The standing laws that hold in a situation, as the text printed for whoever is in it; empty when none does. */
export function lawsAt(when: string, book: LawBook): string {
  const isNamed = (one: { when: string }) => {
    return one.when === when
  }
  const holding = standingLaws(book.laws)
    .filter((law) => {
      return law.when.some(isNamed) && !law.unless.some(isNamed)
    })
    .map((law) => {
      return lawMarkdown(law, book.whens)
    })
  if (holding.length === 0) {
    return ''
  }
  return [`The laws that hold now (\`${when}\`):`, '', holding.join('\n\n'), ''].join('\n')
}
