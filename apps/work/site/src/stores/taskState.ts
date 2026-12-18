/**
 * The Tasks list as the owner sees it: its rows, narrowed by the words after `/`, and the one selected (the top row
 * while none is). The data comes from `siteData`, the selection lives in the address (`placeState`).
 */
import type { TaskRow } from '../utils/taskRows'
import { computed } from 'vue'
import { filters } from './placeState'
import { nowMs } from './siteData'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { taskRows } from '../utils/taskRows'
import { useCopy } from '../composables/useCopy'

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** The words typed after `/` that the list is narrowed by. */
export const filterWords = computed(() => {
  return filters.tasks?.words ?? ''
})

/** Narrows the list to the rows with these words. */
export function setWords(typed: string): void {
  const filter = (filters.tasks ??= {})
  filter.words = typed
}

function isShown(row: TaskRow): boolean {
  const needle = filterWords.value.trim().toLowerCase()
  return `${row.name} ${row.pill} ${row.title}`.toLowerCase().includes(needle)
}

/** The rows the words leave. */
export const shownRows = computed(() => {
  return (siteFacts.value ? taskRows(siteFacts.value, nowMs.value) : []).filter(isShown)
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

/** Copies the selected row's name: `t-3`. */
export function copyName(): boolean {
  const row = selectedRow.value
  if (row) {
    void copy(row.name)
  }
  return Boolean(row)
}
