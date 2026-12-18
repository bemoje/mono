/** The old site's addresses (`#tab/row/dialog`) and where each now goes. */
import { shortWorkOrTaskName } from './workNames'

const OLD_ADDRESS = /^#(now|waiting|decisions|laws|timeline)(?:\/([^/]*).*)?$/
const TASK_ROW_ADDRESS = /^(#\/w-[1-9]\d*)\/task-(\d+)$/
const PLACE_OF_TAB: Readonly<Record<string, string>> = {
  now: 'inbox',
  waiting: 'inbox',
  decisions: 'activity',
  laws: 'laws',
  timeline: 'activity',
}

/** A row of Now: a work by its handle goes to its page. */
function nowAddress(row: string): string {
  const work = shortWorkOrTaskName(row)
  return work ? `#/${work}` : `#/inbox/${row}`
}

function newAddress(tab: string, row: string): string {
  const place = PLACE_OF_TAB[tab] ?? 'inbox'
  if (!row) {
    return `#/${place}`
  }
  return tab === 'now' ? nowAddress(row) : `#/${place}/${row}`
}

/**
 * The new address of an old one (`#now/w-3-x`, `#waiting/Q21`, `#laws/LAW-4`), its dialog dropped; any other as it is.
 * A subtask's row was named `task-N` (`#/w-3/task-2`).
 */
export function fromOldAddress(hash: string): string {
  const [, tab, row = ''] = OLD_ADDRESS.exec(hash) ?? []
  return tab ? newAddress(tab, row) : hash.replace(TASK_ROW_ADDRESS, '$1/subtask-$2')
}
