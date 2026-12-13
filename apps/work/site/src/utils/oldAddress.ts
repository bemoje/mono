/** The old site's addresses (`#tab/row/dialog`) and where each now goes. */

const OLD_ADDRESS = /^#(now|waiting|decisions|laws|timeline)(?:\/([^/]*).*)?$/
const PLACE_OF_TAB: Readonly<Record<string, string>> = {
  now: 'inbox',
  waiting: 'inbox',
  decisions: 'activity',
  laws: 'laws',
  timeline: 'activity',
}
const PIECE_HANDLE = /^(w-\d+)(?:-[a-z0-9-]*)?$/
const ORDER_LINE = /^next-(\d+)$/

/** A row of Now: a piece by its handle goes to its page, the order's `next-3` to `order-3`. */
function nowAddress(row: string): string {
  const piece = PIECE_HANDLE.exec(row)?.[1]
  if (piece) {
    return `#/${piece}`
  }
  const order = ORDER_LINE.exec(row)?.[1]
  return order ? `#/inbox/order-${order}` : `#/inbox/${row}`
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
