/** What the site shows (README, "The site"): the rows of every tab, what the agents at work are doing, and the law book. */
import { EVENT_FIELDS } from '../events/workEvents'
import type { EventField } from '../events/workEvents'
import type { LawBook } from '../laws/Law'
import type { LiveAgent } from '../status/statusLive'
import { QUIET_MS } from '../page/statusPage'
import type { RunGit } from '../git/runGit'
import { STATUS_TABS } from '../page/statusPage'
import type { SiteRow } from '../page/statusPage'
import type { StatusTabSpec } from '../page/statusPage'
import { attentionOf } from '../status/statusAttention'
import { gatherStatus } from '../status/statusGather'
import path from 'node:path'
import { readAllLive } from '../status/statusLive'
import { readLawBook } from '../laws/lawBookFile'
import { rowsForSite } from '../page/statusPage'
import { statusRows } from '../status/statusRows'

/** The types of event the owner records by hand on the site. */
export const SITE_EVENT_TYPES = ['decision', 'note', 'deferred', 'blocked', 'found', 'order-set'] as const

export type SiteData = {
  readonly rows: readonly SiteRow[]
  readonly tabs: readonly StatusTabSpec[]
  /** When the rows were made, ISO. */
  readonly madeAt: string
  /** The name of the main checkout's folder: which repository the site shows. */
  readonly repoName: string
  /** The main checkout, absolute, with `/`: what a file's link is built on. */
  readonly root: string
  /** `owner/name` on GitHub, when the origin says it. */
  readonly repo?: string
  /** An agent at work whose row has had no news for this long reads "quiet". */
  readonly quietMs: number
  /** What each agent at work is doing, by agent. */
  readonly live: Readonly<Record<string, LiveAgent>>
  readonly book: LawBook
  /** The fields of each type of `SITE_EVENT_TYPES`, as `checkedEvent` checks them: the event form is drawn from it. */
  readonly eventFields: Readonly<Record<string, Readonly<Record<string, EventField>>>>
}

/** Everything the site shows of the main checkout, gathered now. */
export function siteData(main: string, how: { readonly run: RunGit; readonly now?: Date }): SiteData {
  const now = how.now ?? new Date()
  const book = readLawBook(main)
  const facts = gatherStatus(main, { run: how.run, laws: book.laws, now })
  return {
    rows: rowsForSite(statusRows(facts, attentionOf(facts, now))),
    tabs: STATUS_TABS,
    madeAt: facts.madeAt,
    repoName: path.basename(main),
    root: facts.root,
    ...(facts.repo ? { repo: facts.repo } : {}),
    quietMs: QUIET_MS,
    live: readAllLive(main),
    book,
    eventFields: Object.fromEntries(
      SITE_EVENT_TYPES.map((type) => {
        return [type, EVENT_FIELDS[type]]
      })
    ),
  }
}
