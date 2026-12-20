/**
 * The Tasks list and the Works list as the owner sees them: the rows of the one in view, narrowed by the words after
 * `/`, and the one selected (the top row while none is). The data comes from `siteData`, the selection lives in the
 * address (`placeState`).
 */
import type { RosterKind } from '../utils/rosterRows'
import type { RosterRow } from '../utils/rosterRows'
import { computed } from 'vue'
import { filters } from './placeState'
import { missingName } from './placeState'
import { nowMs } from './siteData'
import { place } from './placeState'
import { rosterRows } from '../utils/rosterRows'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** Which list is in view: the Works list in Works, else the Tasks list. */
export const kindInView = computed((): RosterKind => {
  return place.value === 'works' ? 'work' : 'task'
})

/** The words typed after `/` that the list is narrowed by. */
export const filterWords = computed(() => {
  return filters[`${kindInView.value}s`]?.words ?? ''
})

/** Narrows the list to the rows with these words. */
export function setWords(typed: string): void {
  const filter = (filters[`${kindInView.value}s`] ??= {})
  filter.words = typed
}

function isShown(row: RosterRow): boolean {
  const needle = filterWords.value.trim().toLowerCase()
  return `${row.name} ${row.pill} ${row.title} ${row.stage}`.toLowerCase().includes(needle)
}

/** The rows the words leave. */
export const shownRows = computed(() => {
  return (siteFacts.value ? rosterRows(siteFacts.value, kindInView.value, nowMs.value) : []).filter(isShown)
})

/** The selected row; the top one while the address names none the list shows, and none for one the data lacks. */
export const selectedRow = computed(() => {
  if (missingName.value) {
    return undefined
  }
  return (
    shownRows.value.find((row) => {
      return row.name === selectedName.value
    }) ?? shownRows.value[0]
  )
})

/** Whether Tasks or Works is in view: the places whose address names the row the list shows. */
const isRosterPlace = computed(() => {
  return place.value === 'tasks' || place.value === 'works'
})

/** The work or task the address names when the words hide it; none when they show it. */
const hiddenName = computed(() => {
  const name = selectedName.value
  const isShownName = shownRows.value.some((row) => {
    return row.name === name
  })
  return isRosterPlace.value && name && !isShownName ? name : ''
})

/** The name the address must carry: the selected row's, or none when the list shows none. */
const listedName = computed(() => {
  return selectedRow.value?.name ?? ''
})

/**
 * The address and the pane name the same work or task as the list, always. One gone to by a link, the palette or the
 * address that the words hide: the words go, so the list shows it. Any other row shown, as the top one of a bare
 * address, or the top one the words or new data leave: the address names it, or none when the list shows none.
 */
watch(
  [place, selectedName, hiddenName, listedName],
  ([where, name, hidden, listed], [placeBefore, nameBefore]) => {
    if (!isRosterPlace.value) {
      return
    }
    const isGoneTo = where !== placeBefore || name !== nameBefore
    if (hidden && isGoneTo) {
      setWords('')
    } else if (listed !== name) {
      selectName(listed)
    }
  }
)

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

/** Copies the selected row's name: `t-3`, `w-12`. */
export function copyName(): boolean {
  const row = selectedRow.value
  if (row) {
    void copy(row.name)
  }
  return Boolean(row)
}
