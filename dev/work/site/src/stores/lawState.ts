/**
 * The law book as the owner sees it: its rows, narrowed by a chip, and the one selected. The data comes from
 * `siteData`, the selection lives in the address (`placeState`). The chips' counts are of everything.
 */
import type { LawRow } from '../utils/lawRows'
import type { ListChip } from '../utils/listChips'
import { computed } from 'vue'
import { filters } from './placeState'
import { keepAddressOnShownRow } from './keepAddressOnShownRow'
import { lawRows } from '../utils/lawRows'
import { place } from './placeState'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { useCopy } from '../composables/useCopy'

/** Which rows a chip shows: the book as it stands, with what is proposed, or the repealed laws. */
type LawChip = '' | 'repealed'

/** The chips of Laws, in their order: what each narrows to, and its words. */
export const CHIPS: readonly ListChip<LawChip>[] = [
  { id: '', label: 'Standing and proposed' },
  { id: 'repealed', label: 'Repealed' },
]

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** Every row of the book: made only when the data changes. */
const allRows = computed(() => {
  return siteFacts.value ? lawRows(siteFacts.value) : []
})

/** The chip Laws is narrowed by; none for all. */
export const activeChip = computed(() => {
  // The cast holds because only setChip sets the chip, with a chip of this list
  return (filters.laws?.chip ?? '') as LawChip
})

/** The chip of no id shows every row that is not repealed; the chip `repealed` the others. */
function isShownBy(chipId: LawChip, row: LawRow): boolean {
  return (chipId === 'repealed') === (row.group === 'repealed')
}

/** The rows the chip leaves. */
export const shownRows = computed(() => {
  return allRows.value.filter((row) => {
    return isShownBy(activeChip.value, row)
  })
})

/** How many rows each chip shows: of the whole book. */
export const chipCounts = computed(() => {
  const count = (chipId: LawChip): number => {
    return allRows.value.filter((row) => {
      return isShownBy(chipId, row)
    }).length
  }
  return new Map(
    CHIPS.map((each) => {
      return [each.id, count(each.id)] as const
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
  choose: selectName,
})

/** `moveBy`: the next row, or the one before. `moveByGroup`: the first row of the next group, or of the one before. */
export const { moveBy, moveByGroup } = cursor

/** Narrows the table to the rows of a chip. */
export function setChip(id: LawChip): void {
  const filter = (filters.laws ??= {})
  filter.chip = id
}

/** Selects a row and turns on the chip that shows it: a law just repealed is under Repealed. */
export function showRow(name: string): void {
  const row = allRows.value.find((one) => {
    return one.name === name
  })
  if (row && !isShownBy(activeChip.value, row)) {
    setChip(row.group === 'repealed' ? 'repealed' : '')
  }
  selectName(name)
}

/** Copies the selected row's name: `LAW-5`, or a proposal's `Q19`. */
export function copyName(): boolean {
  const row = selectedRow.value
  if (row) {
    void copy(row.proposal ? row.name : row.label)
  }
  return Boolean(row)
}

keepAddressOnShownRow({
  isInView: () => {
    return place.value === 'laws'
  },
  addressName: () => {
    return selectedName.value
  },
  shownRows: () => {
    return shownRows.value
  },
  selectedRow: () => {
    return selectedRow.value
  },
})
