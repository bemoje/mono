/** What the agents at work are doing, as a row and its values show it. */
import type { LiveAgent } from '../../src/status/statusLive'
import type { SiteRow } from '../../src/page/statusPage'
import { age } from './ages'

export type Live = Readonly<Record<string, LiveAgent>>

/** When a row last had news: its own, or newer, that of an agent of it at work. */
export function newsOf(row: SiteRow, live: Live): string {
  let latest = row.newsAt ?? ''
  for (const agent of row.atWork ?? []) {
    const at = live[agent]?.at
    if (at && at > latest) {
      latest = at
    }
  }
  return latest
}

/** A row's state: its own, or "quiet 40 min" when it has agents at work and no news for that long. */
export function stateOf(row: SiteRow, live: Live, now: number, quietMs: number): SiteRow['state'] {
  if (row.state && row.atWork?.length) {
    const news = newsOf(row, live)
    if (news && now - Date.parse(news) >= quietMs) {
      return { word: `quiet ${age(now, news)}`, tone: 'attn' }
    }
  }
  return row.state
}

/** The sum of what an agent's files added or took away. */
export function sumOf(agent: LiveAgent, what: 'plus' | 'minus'): number {
  return agent.files.reduce((sum, file) => {
    return sum + file[what]
  }, 0)
}

export function committedCount(agent: LiveAgent): number {
  return agent.files.filter((file) => {
    return file.committed
  }).length
}
