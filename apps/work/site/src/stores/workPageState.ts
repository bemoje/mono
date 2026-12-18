/**
 * A work's page as the owner sees it: its subtasks, its story and its papers as rows, the selected one (the top row
 * while the address names none the page shows), and the moves between them. The data comes from `siteData`, the
 * selection lives in the address (`placeState`) by the row's name, so a row that comes in leaves it where it was.
 */
import type { WorkRow } from '../utils/workRows'
import type { WorkSection } from '../utils/workRows'
import { computed } from 'vue'
import { nowMs } from './siteData'
import { openFormName } from './placeState'
import { place } from './placeState'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { isWorkPlace } from '../utils/workNames'
import { workOfPlace } from '../utils/workNames'
import { shortSha } from '../utils/workNames'
import { siteFacts } from './siteData'
import { paperRows } from '../utils/workRows'
import { storyRows } from '../utils/workRows'
import { subtaskRows } from '../utils/workRows'
import { useCopy } from '../composables/useCopy'

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** The work in view; none while the address names one the data lacks. */
export const workInView = computed(() => {
  return siteFacts.value ? workOfPlace(place.value, siteFacts.value) : undefined
})

/** The address names a work the data does not hold: closed long ago, or never there. */
export const isWorkMissing = computed(() => {
  return Boolean(siteFacts.value) && isWorkPlace(place.value) && !workInView.value
})

/** The rows of the subtasks of the work in view. */
export const subtaskRowsInView = computed(() => {
  return workInView.value ? subtaskRows(workInView.value) : []
})

/** The rows of the story of the work in view, newest first. */
export const storyRowsInView = computed(() => {
  return workInView.value && siteFacts.value ? storyRows(workInView.value, siteFacts.value, nowMs.value) : []
})

/** The rows of the papers of the work in view. */
export const paperRowsInView = computed(() => {
  return workInView.value ? paperRows(workInView.value) : []
})

/** Every row, as the list shows them: the subtasks, the story, then the papers. */
const rows = computed(() => {
  return [...subtaskRowsInView.value, ...storyRowsInView.value, ...paperRowsInView.value]
})

/** The selected row; the top one while the address names none the page shows. */
export const selectedRow = computed(() => {
  return (
    rows.value.find((row) => {
      return row.name === selectedName.value
    }) ?? rows.value[0]
  )
})

/** The paper of the selected row, when it is a paper: its design, its plan or another. */
export const paperInView = computed(() => {
  const thing = selectedRow.value?.thing
  return thing?.kind === 'paper' ? thing.paper : undefined
})

const cursor = rowCursor({
  rows: () => {
    return rows.value
  },
  groupOf: (row) => {
    return row.section
  },
  current: () => {
    return selectedRow.value
  },
  choose: selectName,
})

/** The next row, or the one before; the last and the first stay. */
export const moveBy = cursor.moveBy

/** The first row of the next section (Subtasks, Story, Papers), or of the one before. */
export const moveBySection = cursor.moveByGroup

/** The first row of a section: Subtasks (`t`) or Story (`s`). */
export function goToSection(section: WorkSection): boolean {
  const first = rows.value.find((row) => {
    return row.section === section
  })
  if (!first || first.name === selectedRow.value?.name) {
    return false
  }
  selectName(first.name)
  return true
}

/** Shows a paper of the work, by its path: its design (`d`) or its plan (`p`). */
export function showPaper(path: string | undefined): boolean {
  if (!path || path === selectedName.value) {
    return false
  }
  selectName(path)
  return true
}

/** The agent of the selected row, when it is an agent's run. */
export const selectedAgent = computed(() => {
  const thing = selectedRow.value?.thing
  return thing?.kind === 'run' ? thing.agent : undefined
})

function copyTextOf(row: WorkRow): string {
  if (row.thing.kind === 'subtask') {
    return `subtask ${row.label}`
  }
  return row.thing.kind === 'commit' ? shortSha(row.thing.commit.sha) : row.name
}

/** Copies the selected row's name: `subtask 3`, a commit's hash, an event's or an agent's id; a paper's path. */
export function copyName(): boolean {
  if (selectedRow.value) {
    void copy(copyTextOf(selectedRow.value))
  }
  return Boolean(selectedRow.value)
}

/** Copies the shown paper's path, as the data gives it: from the repository's root. */
export function copyPath(): void {
  if (paperInView.value) {
    void copy(paperInView.value.path)
  }
}

/** Opens the form that closes the work in view (`Shift C`) in the pane; the owner chooses done or given up there. */
export function openCloseForm(): boolean {
  if (!workInView.value || workInView.value.closed) {
    return false
  }
  openFormName.value = 'close'
  return true
}
