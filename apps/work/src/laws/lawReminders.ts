/**
 * The laws printed at the moments they apply: the situation a type of event is, and the text of the laws that hold
 * in a situation. `yarn work event` prints it.
 */
import type { LawBook } from './lawBook'
import type { WorkEventType } from '../events/workEvent'
import { markdownOfLaw } from './lawsText'
import { standingLaws } from './lawBook'

/** The situation an event of a type is: recording a doubt or a breach of a law is using one. */
export const SITUATION_OF_EVENT_TYPE: Partial<Record<WorkEventType, string>> = {
  'law-doubted': 'USING_A_LAW',
  'law-broken': 'USING_A_LAW',
}

/** The standing laws that hold in a situation, as the text printed for whoever is in it; empty when none does. */
export function lawsHoldingIn(situation: string, book: LawBook): string {
  const isNamed = (one: { when: string }) => {
    return one.when === situation
  }
  const holding = standingLaws(book.laws)
    .filter((law) => {
      return law.when.some(isNamed) && !law.unless.some(isNamed)
    })
    .map((law) => {
      return markdownOfLaw(law, book.whens)
    })
  return holding.length === 0
    ? ''
    : [`The laws that hold now (\`${situation}\`):`, '', holding.join('\n\n'), ''].join('\n')
}
