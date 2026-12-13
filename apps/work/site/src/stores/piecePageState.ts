/**
 * A piece's page as the owner sees it: its tasks and its story as rows, the selected one (the top row while the
 * address names none the page shows, or a paper), and the moves between them. The data comes from `workData`, the
 * selection lives in the address (`placeState`) by the row's name, so a row that comes in leaves it where it was.
 */
import type { PieceRow } from '../utils/pieceRows'
import type { PieceSection } from '../utils/pieceRows'
import { computed } from 'vue'
import { now } from './workData'
import { openForm } from './placeState'
import { place } from './placeState'
import { ref } from 'vue'
import { rowCursor } from '../utils/rowCursor'
import { select } from './placeState'
import { selected } from './placeState'
import { shortSha } from '../utils/pieceRows'
import { site } from './workData'
import { storyRows } from '../utils/pieceRows'
import { taskRows } from '../utils/pieceRows'
import { useCopy } from '../composables/useCopy'

const { copied, copy } = useCopy()

/** What `y` copied, for a moment. */
export { copied }

const COPY_FAILED_MS = 4000

/** The browser refused a copy: the status bar says so for a moment. */
export const copyFailed = ref(false)

function copyText(text: string): void {
  copy(text).catch(() => {
    copyFailed.value = true
    setTimeout(() => {
      copyFailed.value = false
    }, COPY_FAILED_MS)
  })
}

/** The piece in view; none while the address names one the data lacks. */
export const piece = computed(() => {
  return site.value?.pieces.find((one) => {
    return `w-${one.number}` === place.value
  })
})

/** The address names a piece the data does not hold: closed long ago, or never there. */
export const isMissing = computed(() => {
  return Boolean(site.value) && place.value.startsWith('w-') && !piece.value
})

export const tasks = computed(() => {
  return piece.value ? taskRows(piece.value) : []
})

export const story = computed(() => {
  return piece.value && site.value ? storyRows(piece.value, site.value, now.value) : []
})

/** Every row, as the list shows them: the tasks, then the story. */
const rows = computed(() => {
  return [...tasks.value, ...story.value]
})

/** The piece's design or plan, or another paper, when the address names it. */
export const paper = computed(() => {
  return piece.value?.papers.find((one) => {
    return one.path === selected.value
  })
})

/** The selected row; the top one while the address names none the page shows, and none while it names a paper. */
export const current = computed(() => {
  return (
    rows.value.find((row) => {
      return row.name === selected.value
    }) ?? (paper.value ? undefined : rows.value[0])
  )
})

const cursor = rowCursor({
  rows: () => {
    return rows.value
  },
  groupOf: (row) => {
    return row.section
  },
  current: () => {
    return current.value
  },
  choose: select,
})

/** The next row, or the one before; the last and the first stay. */
export const moveBy = cursor.moveBy

/** The first row of the next section (Tasks, Story), or of the one before. */
export const moveBySection = cursor.moveByGroup

/** The first row of a section: Tasks (`t`) or Story (`s`). */
export function goToSection(section: PieceSection): boolean {
  const first = rows.value.find((row) => {
    return row.section === section
  })
  if (!first || first.name === current.value?.name) {
    return false
  }
  select(first.name)
  return true
}

/** Shows a paper of the piece, by its path: its design (`d`) or its plan (`p`). */
export function showPaper(path: string | undefined): boolean {
  if (!path || path === selected.value) {
    return false
  }
  select(path)
  return true
}

function copyOf(row: PieceRow): string {
  if (row.thing.kind === 'task') {
    return `task ${row.label}`
  }
  return row.thing.kind === 'commit' ? shortSha(row.thing.commit.sha) : row.name
}

/** Copies the selected row's name: `task 3`, a commit's hash, an event's or an agent's id; a paper's path. */
export function copyName(): boolean {
  const text = current.value ? copyOf(current.value) : paper.value?.path
  if (text) {
    copyText(text)
  }
  return Boolean(text)
}

/** Copies the shown paper's path, as the data gives it: from the repository's root. */
export function copyPath(): void {
  if (paper.value) {
    copyText(paper.value.path)
  }
}

/** Opens the form that closes the piece in view (`Shift C`) in the pane; the owner chooses done or given up there. */
export function askToClose(): boolean {
  if (!piece.value || piece.value.closed) {
    return false
  }
  openForm.value = 'close'
  return true
}
