/** The old site's addresses (`#tab/row/dialog`) and where each now goes. */
import { shortPieceName } from './pieceNames'

const OLD_ADDRESS = /^#(now|waiting|decisions|laws|timeline)(?:\/([^/]*).*)?$/
const PLACE_OF_TAB: Readonly<Record<string, string>> = {
  now: 'inbox',
  waiting: 'inbox',
  decisions: 'activity',
  laws: 'laws',
  timeline: 'activity',
}

/** A row of Now: a piece by its handle goes to its page. */
function nowAddress(row: string): string {
  const piece = shortPieceName(row)
  return piece ? `#/${piece}` : `#/inbox/${row}`
}

function newAddress(tab: string, row: string): string {
  const place = PLACE_OF_TAB[tab] ?? 'inbox'
  if (!row) {
    return `#/${place}`
  }
  return tab === 'now' ? nowAddress(row) : `#/${place}/${row}`
}

/** The new address of an old one (`#now/w-3-x`, `#waiting/Q21`, `#laws/LAW-4`), its dialog dropped; any other as it is. */
export function fromOldAddress(hash: string): string {
  const [, tab, row = ''] = OLD_ADDRESS.exec(hash) ?? []
  return tab ? newAddress(tab, row) : hash
}
