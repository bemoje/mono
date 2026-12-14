/**
 * The Inbox as the owner sees it: its rows, narrowed by a chip and the words after `/`, the one selected (the top
 * row while none is), and what became of the selected thing when it went away. The data comes from `siteData`, the
 * selection lives in the address (`placeState`).
 */
import type { InboxGroup } from '../utils/inboxRows'
import type { InboxRow } from '../utils/inboxRows'
import { INBOX_GROUPS } from '../utils/inboxRows'
import type { ListChip } from '../utils/listChips'
import { computed } from 'vue'
import { filters } from './placeState'
import { consumeLastWrite } from './writeState'
import { goneWords } from '../utils/settlements'
import { markLooked } from './lookedState'
import { nowMs } from './siteData'
import { place } from './placeState'
import { reactive } from 'vue'
import { ref } from 'vue'
import { rowCursor } from '../utils/rowCursor'
import { inboxRows } from '../utils/inboxRows'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

/** Which group a chip shows: none narrows nothing; Up next has no chip. */
export type InboxChip = '' | Exclude<InboxGroup, 'next'>

/** The chips of the Inbox, in the order of its groups: what each narrows to, and its words. */
export const CHIPS: readonly ListChip<InboxChip>[] = [
  { id: '', label: 'Everything' },
  ...INBOX_GROUPS.flatMap(({ id, title }) => {
    return id === 'next' ? [] : [{ id, label: title }]
  }),
]

/** What a thing put off or in doubt would be settled as, once confirmed. */
export type Settling = 'done' | 'dropped' | 'holds'

/** A thing that left the list while it was selected, and what became of it; whether it was a law proposal. */
type Gone = {
  readonly words: string
  readonly name: string
  readonly label: string
  readonly isProposal: boolean
  /** It went by the owner's own answer or settling in the pane: Claude hears of it. */
  readonly isOwnWrite: boolean
}

/** The row that takes the place of a thing that went: the next one that is still there, else the one before. */
function neighbourOf(
  name: string,
  rowsBefore: readonly InboxRow[],
  rowsAfter: readonly InboxRow[]
): InboxRow | undefined {
  const at = rowsBefore.findIndex((row) => {
    return row.name === name
  })
  const names = new Set(
    rowsAfter.map((row) => {
      return row.name
    })
  )
  const later = rowsBefore.slice(at + 1).find((row) => {
    return names.has(row.name)
  })
  const earlier = rowsBefore.slice(0, at).findLast((row) => {
    return names.has(row.name)
  })
  return rowsAfter.find((row) => {
    return row.name === (later ?? earlier)?.name
  })
}

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** Every row of the Inbox: the groups in order. */
const allRows = computed(() => {
  return siteFacts.value ? inboxRows(siteFacts.value, nowMs.value) : []
})

/** The chip the Inbox is narrowed by; none for all. */
export const activeChip = computed(() => {
  // The cast holds because only setChip sets the chip, with a chip of this list
  return (filters.inbox?.chip ?? '') as InboxChip
})

/** The words typed after `/` that the Inbox is narrowed by. */
export const filterWords = computed(() => {
  return filters.inbox?.words ?? ''
})

function isShown(row: InboxRow): boolean {
  const needle = filterWords.value.trim().toLowerCase()
  const text = `${row.label} ${row.pill} ${row.title} ${row.pieceName}`.toLowerCase()
  return (!activeChip.value || row.group === activeChip.value) && text.includes(needle)
}

/** The doubts and breaches of a law, as the Inbox settles them. */
export function matterRowsOfLaw(number: number | undefined): InboxRow[] {
  return allRows.value.filter(({ thing }) => {
    return (thing.kind === 'doubt' || thing.kind === 'breach') && thing.event.law === number
  })
}

/** The rows the chip and the words leave. */
export const shownRows = computed(() => {
  return allRows.value.filter(isShown)
})

/** How many rows each chip shows: of the whole, never of what is shown. A thing put off counts as none. */
export const chipCounts = computed(() => {
  const counted = allRows.value.filter((row) => {
    return row.group !== 'needs' || row.needsYou
  })
  return new Map(
    CHIPS.map(({ id }) => {
      const ofChip = counted.filter((row) => {
        return !id || row.group === id
      })
      return [id, ofChip.length] as const
    })
  )
})

/** The selected row; the top one while the address names none the list shows. */
export const selectedRow = computed(() => {
  return (
    shownRows.value.find((row) => {
      return row.name === selectedName.value
    }) ?? shownRows.value[0]
  )
})

/** The choice made for a row and not yet confirmed, by the row's name: kept in memory only. */
export const settling = reactive<Record<string, Settling>>({})

/** Chooses how a row would be settled, until it is confirmed or cleared. */
export function setSettling(name: string, how: Settling): void {
  settling[name] = how
}

/** Clears the choice made for a row: it was confirmed, or the owner took it back. */
export function clearSettling(name: string): void {
  delete settling[name]
}

/** Set when the selected thing went away; kept until the owner moves. */
export const gone = ref<Gone>()

/** Selects a row, as the owner's own move: what became of the thing that went is no longer said. */
export function selectRowAndClearGone(name: string): void {
  gone.value = undefined
  selectName(name)
}

const cursor = rowCursor({
  rows: () => {
    return shownRows.value
  },
  groupOf: (row) => {
    return row.group
  },
  current: () => {
    return selectedRow.value
  },
  choose: selectRowAndClearGone,
})

const { indexOfCurrent } = cursor

/** `moveBy`: the next row, or the one before. `moveByGroup`: the first row of the next group, or of the one before. */
export const { moveBy, moveByGroup } = cursor

/** The next row that waits on the owner, after the selected one and round to the top. */
export function moveToNextNeed(): boolean {
  const rows = shownRows.value
  const from = indexOfCurrent()
  const next = [...rows.slice(from + 1), ...rows.slice(0, from)].find((row) => {
    return row.needsYou
  })
  if (next) {
    selectRowAndClearGone(next.name)
  }
  return Boolean(next)
}

/** Narrows the list to the groups of a chip. */
export function setChip(id: InboxChip): void {
  const filter = (filters.inbox ??= {})
  filter.chip = id
}

/** Narrows the list to the rows with these words. */
export function setWords(typed: string): void {
  const filter = (filters.inbox ??= {})
  filter.words = typed
}

/** Copies the selected row's name: `Q21`, `LAW-5`, `w-12`. */
export function copyName(): boolean {
  const row = selectedRow.value
  if (row) {
    void copy(row.label)
  }
  return Boolean(row)
}

let lastSelectedName = ''

watch(selectedName, (name) => {
  if (name) {
    lastSelectedName = name
  }
})

/**
 * The list never jumps: the selection is a thing, not an index. When the selected thing leaves the data (answered
 * elsewhere, an agent reported), the selection goes to its neighbour and `gone` says what became of it.
 */
watch(allRows, (rows, before) => {
  const was = before.find((row) => {
    return row.name === lastSelectedName
  })
  const isGone =
    was &&
    place.value === 'inbox' &&
    !rows.some((row) => {
      return row.name === was.name
    })
  if (!was || !isGone || !siteFacts.value) {
    return
  }
  gone.value = {
    words: goneWords(was, siteFacts.value),
    name: was.name,
    label: was.label,
    isProposal: was.thing.kind === 'proposal',
    isOwnWrite: consumeLastWrite(was.name),
  }
  const next = neighbourOf(was.name, before.filter(isShown), shownRows.value)
  if (next) {
    selectName(next.name)
  }
})

/** A piece's summary, shown, is looked at: the top bar then leaves its news out until something new comes in. */
watch([selectedRow, siteFacts], () => {
  if (place.value === 'inbox' && selectedRow.value?.thing.kind === 'piece') {
    markLooked(selectedRow.value.thing.piece.handle)
  }
})
