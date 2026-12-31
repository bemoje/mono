import type { SiteEventOf } from '../../../src/server/siteTypes'
import { questionName } from '../../../src/events/questions'

/** The name of a law proposal's row, and of its address: its number, or its id when it has none. */
export function questionRowName(event: SiteEventOf<'law-proposal'>): string {
  return questionName(event) ?? event.id
}
