/** The old site's addresses (`#tab/row/dialog`, `#/inbox/w-12`, `#/w-12/<row>`) and where each now goes. */
import { shortWorkOrTaskName } from './workNames'

const OLD_ADDRESS = /^#(now|waiting|decisions|laws|timeline)(?:\/([^/]*).*)?$/
const INBOX_WORK_OR_TASK_ADDRESS = /^#\/inbox\/([wt]-[1-9]\d*)$/
const PAGE_ADDRESS = /^#\/([wt])(-[1-9]\d*)(\/.*)?$/
const TASK_ROW = /^\/task-(\d+)$/
const LIST_OF_KIND: Readonly<Record<string, string>> = { w: 'works', t: 'tasks' }
const PLACE_OF_TAB: Readonly<Record<string, string>> = {
  now: 'inbox',
  waiting: 'inbox',
  decisions: 'activity',
  laws: 'laws',
  timeline: 'activity',
}

/** A work or a task in its list: `#/works/w-12`. */
function listAddress(name: string): string {
  return `#/${LIST_OF_KIND[name.charAt(0)]}/${name}`
}

/** A row of Now: a work by its handle goes to its row in its list. */
function nowAddress(row: string): string {
  const work = shortWorkOrTaskName(row)
  return work ? listAddress(work) : `#/inbox/${row}`
}

function newAddress(tab: string, row: string): string {
  const place = PLACE_OF_TAB[tab] ?? 'inbox'
  if (!row) {
    return `#/${place}`
  }
  return tab === 'now' ? nowAddress(row) : `#/${place}/${row}`
}

/** The page of a work or a task (`#/w-12`, `#/w-12/<row>`) is its row in its list; a subtask's row was `task-N`. */
function pageAddress(kind: string, number: string, row: string): string {
  return `${listAddress(`${kind}${number}`)}${row.replace(TASK_ROW, '/subtask-$1')}`
}

/** The new address of an old one (`#now/w-3-x`, `#waiting/Q21`, `#laws/LAW-4`, `#/inbox/w-12`, `#/w-12`), its dialog dropped; any other as it is. */
export function fromOldAddress(hash: string): string {
  const [, tab, row = ''] = OLD_ADDRESS.exec(hash) ?? []
  if (tab) {
    return newAddress(tab, row)
  }
  const [, inboxed] = INBOX_WORK_OR_TASK_ADDRESS.exec(hash) ?? []
  if (inboxed) {
    return listAddress(inboxed)
  }
  const [, kind, number, pageRow = ''] = PAGE_ADDRESS.exec(hash) ?? []
  return kind && number ? pageAddress(kind, number, pageRow) : hash
}
