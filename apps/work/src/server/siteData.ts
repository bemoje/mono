/** What the site shows (README, "The site"): the rows of every tab, what the agents at work are doing, and the law book. */
import type { LawBook } from '../laws/Law'
import type { LiveAgent } from '../status/statusLive'
import { QUIET_MS } from '../page/statusPage'
import type { RunGit } from '../git/runGit'
import { STATUS_TABS } from '../page/statusPage'
import type { SiteRow } from '../page/statusPage'
import type { StatusTabSpec } from '../page/statusPage'
import { attentionOf } from '../status/statusAttention'
import { gatherStatus } from '../status/statusGather'
import { readAllLive } from '../status/statusLive'
import { readLawBook } from '../laws/lawBookFile'
import { rowsForSite } from '../page/statusPage'
import { statusRows } from '../status/statusRows'

export type SiteData = {
  readonly rows: readonly SiteRow[]
  readonly tabs: readonly StatusTabSpec[]
  /** When the rows were made, ISO. */
  readonly madeAt: string
  /** The main checkout, absolute, with `/`: what a file's link is built on. */
  readonly root: string
  /** `owner/name` on GitHub, when the origin says it. */
  readonly repo?: string
  /** An agent at work whose row has had no news for this long reads "quiet". */
  readonly quietMs: number
  /** What each agent at work is doing, by agent. */
  readonly live: Readonly<Record<string, LiveAgent>>
  readonly book: LawBook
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
    root: facts.root,
    ...(facts.repo ? { repo: facts.repo } : {}),
    quietMs: QUIET_MS,
    live: readAllLive(main),
    book,
  }
}
