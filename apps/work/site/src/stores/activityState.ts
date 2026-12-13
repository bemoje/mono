/**
 * Activity as the owner sees it: the log's rows, narrowed by a chip, a piece and the words after `/`, and the one
 * selected. The data comes from `siteData`, the selection lives in the address (`placeState`). The chips' counts are
 * of everything; what is narrowed is only what is listed.
 */
import type { ActivityKind } from '../utils/activityRows'
import type { ActivityRow } from '../utils/activityRows'
import { activityRows } from '../utils/activityRows'
import type { ListChip } from '../utils/listChips'
import { computed } from 'vue'
import { nextChipId } from '../utils/listChips'
import { filters } from './placeState'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { useCopy } from '../composables/useCopy'

/** Which kind of line a chip shows; none shows all. */
export type ActivityChip = '' | Exclude<ActivityKind, 'other'>

/** The chips of Activity, in their order: what each narrows to, and its words. */
export const CHIPS: readonly ListChip<ActivityChip>[] = [
  { id: '', label: 'All' },
  { id: 'question', label: 'Questions' },
  { id: 'decision', label: 'Decisions' },
  { id: 'agent', label: 'Agents' },
  { id: 'commit', label: 'Commits' },
  { id: 'law', label: 'Laws' },
  { id: 'note', label: 'Notes, finds' },
]

/** The piece filter's value for the lines of no piece. */
export const NO_PIECE_FILTER = '-'

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** Every line of the log, newest first: made only when the data changes, never by a filter or the clock. */
export const allRows = computed(() => {
  return siteFacts.value ? activityRows(siteFacts.value) : []
})

/** The chip Activity is narrowed by; none for all. */
export const activeChip = computed(() => {
  // The cast holds because only setChip sets the chip, with a chip of this list
  return (filters.activity?.chip ?? '') as ActivityChip
})

/** The words typed after `/` that Activity is narrowed by. */
export const filterWords = computed(() => {
  return filters.activity?.words ?? ''
})

/** The piece Activity is narrowed to: its handle, `NO_PIECE_FILTER`, or none for every piece. */
export const pieceFilter = computed(() => {
  return filters.activity?.piece ?? ''
})

const rowByNameOrEventId = computed(() => {
  return new Map(
    allRows.value.flatMap((row) => {
      return [
        [row.name, row] as const,
        ...row.events.map((event) => {
          return [event.id, row] as const
        }),
      ]
    })
  )
})

function isShown(row: ActivityRow): boolean {
  const needle = filterWords.value.trim().toLowerCase()
  const isOfPiece =
    !pieceFilter.value ||
    (pieceFilter.value === NO_PIECE_FILTER ? !row.pieceHandle : row.pieceHandle === pieceFilter.value)
  return (!activeChip.value || row.kind === activeChip.value) && isOfPiece && row.search.includes(needle)
}

/** The rows the chip, the piece and the words leave. */
export const shownRows = computed(() => {
  return allRows.value.filter(isShown)
})

/** How many of everything there are, by chip: of the whole, never of what is shown. */
export const chipCounts = computed(() => {
  const all = new Map<string, number>([['', allRows.value.length]])
  for (const row of allRows.value) {
    all.set(row.kind, (all.get(row.kind) ?? 0) + 1)
  }
  return all
})

/** The line of the thing the address names: by the first event of a line or by any event behind it. */
export const namedRow = computed(() => {
  return rowByNameOrEventId.value.get(selectedName.value)
})

/** The selected row; the top one while the address names none the list shows. */
export const selectedRow = computed(() => {
  return (
    shownRows.value.find((row) => {
      return row.name === namedRow.value?.name
    }) ?? shownRows.value[0]
  )
})

const cursor = rowCursor({
  rows: () => {
    return shownRows.value
  },
  groupOf: (row) => {
    return row.day
  },
  current: () => {
    return selectedRow.value
  },
  choose: selectName,
})

/** `moveBy`: the next row, or the one before. `moveByGroup`: the first row of the next day, or of the one before. */
export const { moveBy, moveByGroup } = cursor

/** Narrows the log to the lines of a chip. */
export function setChip(id: ActivityChip): void {
  const filter = (filters.activity ??= {})
  filter.chip = id
}

/** Narrows the list to the chip after this one, round to the first. */
export function selectNextChip(): void {
  setChip(nextChipId(CHIPS, activeChip.value) ?? '')
}

/** Narrows the log to the lines of a piece: its handle, `NO_PIECE_FILTER`, or none for every piece. */
export function setPieceFilter(handle: string): void {
  const filter = (filters.activity ??= {})
  filter.piece = handle
}

/** Narrows the log to the lines with these words. */
export function setWords(typed: string): void {
  const filter = (filters.activity ??= {})
  filter.words = typed
}

/** Copies the selected line's name: its event's id, or a commit's hash. */
export function copyName(): boolean {
  const row = selectedRow.value
  if (row) {
    void copy(row.name)
  }
  return Boolean(row)
}

/**
 * The selection is a thing, not an index, so a line that comes in at the top changes nothing: while the address names
 * none, the top line is selected into it once, and stays selected as lines come in above. A name that is only an
 * event behind a line becomes the line's own. A filter that leaves the selected line out does not change it: the
 * list shows its top line meanwhile, and the selection is back when the filter is gone.
 */
export function pinSelection(): void {
  const onRow = namedRow.value?.name
  if (onRow && onRow !== selectedName.value) {
    selectName(onRow)
  } else if (!selectedName.value && selectedRow.value) {
    selectName(selectedRow.value.name)
  }
}
