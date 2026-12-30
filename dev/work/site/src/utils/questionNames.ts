import type { SiteEvent } from '../../../src/server/siteFacts'
import { questionName } from '../../../src/events/questions'
import { questionNumber } from '../../../src/events/questions'

/** The name of a question to the owner, Q21, and its number, when it has one. */
export { questionName, questionNumber }

/** The name of a question's row, and of its address: Q21, or its id when it has no number. */
export function questionRowName(event: SiteEvent): string {
  return questionName(event) ?? event.id
}

/** What a question is called on screen: Q21, or Q when it has no number (one of the old shape). */
export function questionLabel(event: SiteEvent): string {
  return questionName(event) ?? 'Q'
}
