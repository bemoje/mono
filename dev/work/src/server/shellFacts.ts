import type { SiteShell } from './siteTypes'
import { EVENT_FIELDS } from '../events/eventFields'
import { isOfKind } from './siteParts'
import { openMatters } from '../events/openMatters'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { withoutLongClosed } from '../events/eventRetention'

/** The types of event the owner records by hand on the site. */
export const SITE_EVENT_TYPES = ['decision', 'note', 'deferred', 'blocked', 'found'] as const

/** What every page of the site needs, gathered now, with no git asked. */
export function shellFacts(mainCheckout: string, now: number): SiteShell {
  const events = withoutLongClosed(readEvents(mainCheckout), now)
  const open = openMatters(events, readLawBook(mainCheckout).laws)
  return {
    madeAt: new Date(now).toISOString(),
    repoName: path.basename(path.resolve(mainCheckout)),
    waitingCount: open.filter(isOfKind('awaiting-owner', 'law-proposal', 'law-doubted', 'law-broken')).length,
    hasLawInDoubt: open.some(isOfKind('law-doubted')),
    eventFields: Object.fromEntries(
      SITE_EVENT_TYPES.map((type) => {
        return [type, EVENT_FIELDS[type]]
      })
    ),
  }
}
