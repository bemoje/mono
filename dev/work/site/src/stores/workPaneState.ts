/**
 * The work or task selected in Tasks or Works, in the pane: its subtasks, story and papers as rows, the cursor on one
 * of them while the keys are in the pane, and the row shown in the whole pane (`shownRowName` of the address). `Enter`
 * takes the keys from the list into the pane's lists and shows a row there; `Esc` goes back one step. The list keeps
 * its own selection, filter and scroll meanwhile.
 */
import type { WorkRow } from '../utils/workRows'
import type { WorkSection } from '../utils/workRows'
import { LIST_ROWS_ID } from '../utils/focusList'
import { closePane } from './narrowState'
import { closeRow } from './placeState'
import { computed } from 'vue'
import { focusList } from '../utils/focusList'
import { focusPaneRows } from '../utils/focusList'
import { isPaneOpen } from './narrowState'
import { nextTick } from 'vue'
import { nowMs } from './siteData'
import { openFormName } from './placeState'
import { openPane } from './narrowState'
import { paperRows } from '../utils/workRows'
import { place } from './placeState'
import { ref } from 'vue'
import { rowCursor } from '../utils/rowCursor'
import { selectedName } from './placeState'
import { selectedRow } from './rosterState'
import { selectName } from './placeState'
import { selectRow } from './placeState'
import { shortSha } from '../utils/workNames'
import { workOrTaskNameOf } from '../utils/workNames'
import { showRow } from './placeState'
import { shownRowName } from './placeState'
import { siteFacts } from './siteData'
import { storyRows } from '../utils/workRows'
import { subtaskRows } from '../utils/workRows'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

const { copied, failed, copy } = useCopy()

/** What `y` copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** The keys move the cursor of the pane's lists, not the list's. */
const isCursorInLists = ref(false)
const cursorName = ref('')

/** The work or task selected in Tasks or Works; none elsewhere. */
export const workInView = computed(() => {
  return place.value === 'tasks' || place.value === 'works' ? selectedRow.value?.item : undefined
})

/** The spec of the work in view: a task has none, nor has an old work. */
export const specInView = computed(() => {
  const item = workInView.value
  return item?.kind === 'work' ? item.spec : undefined
})
/** The design of the work in view: a task has none. */
export const designInView = computed(() => {
  const item = workInView.value
  return item?.kind === 'work' ? item.design : undefined
})
/** The plan of the work in view: a task has none. */
export const planInView = computed(() => {
  const item = workInView.value
  return item?.kind === 'work' ? item.plan : undefined
})

/** The rows of the subtasks of the work in view; none for a task. */
export const subtaskRowsInView = computed(() => {
  return workInView.value ? subtaskRows(workInView.value) : []
})

/** The rows of the story of the work or task in view, newest first. */
export const storyRowsInView = computed(() => {
  return workInView.value && siteFacts.value ? storyRows(workInView.value, siteFacts.value, nowMs.value) : []
})

/** The rows of the papers of the work or task in view. */
export const paperRowsInView = computed(() => {
  return workInView.value ? paperRows(workInView.value) : []
})

/** Every row, as the pane lists them: the subtasks, the story, then the papers. */
export const rowsInView = computed(() => {
  return [...subtaskRowsInView.value, ...storyRowsInView.value, ...paperRowsInView.value]
})

/** The row shown in the whole pane; none while the pane shows the lists. */
export const shownRow = computed(() => {
  const isOfWorkInView = selectedRow.value?.name === selectedName.value
  return isOfWorkInView
    ? rowsInView.value.find((row) => {
        return row.name === shownRowName.value
      })
    : undefined
})

/** The keys are in the pane: on its lists, or on a row it shows. */
export const isInPane = computed(() => {
  return isCursorInLists.value || Boolean(shownRow.value)
})

/** The keys are on the pane's lists, and no row is shown. */
export const isOnPaneLists = computed(() => {
  return isCursorInLists.value && !shownRow.value
})

/** The row the cursor is on: the one shown, else the one last moved to, else the first. */
export const cursorRow = computed(() => {
  return (
    shownRow.value ??
    rowsInView.value.find((row) => {
      return row.name === cursorName.value
    }) ??
    rowsInView.value[0]
  )
})

/** The paper the pane shows, when it shows one. */
export const paperInView = computed(() => {
  const thing = shownRow.value?.thing
  return thing?.kind === 'paper' ? thing.paper : undefined
})

/** The agent the pane shows, when it shows an agent's run. */
export const agentInView = computed(() => {
  const thing = shownRow.value?.thing
  return thing?.kind === 'run' ? thing.agent : undefined
})

/** Another work or task, or another place, starts with the keys in the list. */
watch(
  () => {
    return workInView.value?.handle
  },
  () => {
    isCursorInLists.value = false
    cursorName.value = ''
  }
)

/** A narrow window back on the list's screen, by Esc, its bar or the back button, has the keys and the focus in the list. */
watch(isPaneOpen, (isOpen) => {
  if (!isOpen) {
    isCursorInLists.value = false
    void nextTick(focusList)
  }
})

/** The list taking the focus, by Tab or a click, takes the keys back from the pane's lists. */
document.addEventListener('focusin', (event) => {
  if (event.target instanceof Element && event.target.id === LIST_ROWS_ID) {
    isCursorInLists.value = false
  }
})

/** The cursor moves; a row shown follows it. */
function moveCursorTo(name: string): void {
  cursorName.value = name
  if (shownRow.value) {
    selectRow(name)
  }
}

const cursor = rowCursor({
  rows: () => {
    return rowsInView.value
  },
  groupOf: (row) => {
    return row.section
  },
  current: () => {
    return cursorRow.value
  },
  choose: moveCursorTo,
})

/** The next row, or the one before; the last and the first stay. */
export const moveBy = cursor.moveBy

/** The first row of the next section (Subtasks, Story, Papers), or of the one before. */
export const moveBySection = cursor.moveByGroup

/** Takes the keys into the pane's lists (`Enter` on the list); in a narrow window the pane is the screen. */
export function enterPane(): boolean {
  if (!workInView.value) {
    return false
  }
  isCursorInLists.value = true
  openPane()
  void nextTick(focusPaneRows)
  return true
}

/** Shows a row in the whole pane, its work or task named in the address, with the cursor on it. */
export function openRow(name: string): void {
  const workName = selectedRow.value?.name
  if (workName && workName !== selectedName.value) {
    selectName(workName)
  }
  isCursorInLists.value = true
  cursorName.value = name
  openPane()
  showRow(name)
}

/** `Enter` on the pane's lists: shows the row the cursor is on. */
export function openCursorRow(): boolean {
  if (!cursorRow.value) {
    return false
  }
  openRow(cursorRow.value.name)
  return true
}

/** The first row of a section, Subtasks (`t`) or Story (`s`), with the keys in the pane. */
export function goToSection(section: WorkSection): boolean {
  const first = rowsInView.value.find((row) => {
    return row.section === section
  })
  if (!first || (isInPane.value && first.name === cursorRow.value?.name)) {
    return false
  }
  moveCursorTo(first.name)
  return enterPane()
}

/** A paper a work may have, and its key: spec (`e`), design (`d`), plan (`p`). */
type NamedPaper = 'spec' | 'design' | 'plan'

const NAMED_PAPERS_IN_VIEW = { spec: specInView, design: designInView, plan: planInView } as const

/** Shows a paper of the work in view; for one it lacks, a task's too, says why not. */
export function showNamedPaper(paper: NamedPaper): boolean {
  const item = workInView.value
  const path = NAMED_PAPERS_IN_VIEW[paper].value
  if (!item) {
    return false
  }
  if (!path) {
    return sayDeclined(`${workOrTaskNameOf(item)} has no ${paper}.`)
  }
  if (path === shownRow.value?.name) {
    return false
  }
  openRow(path)
  return true
}

/** `Esc`: from a row to the lists, from the lists to the list (a narrow window's screen too); declined in the list. */
export function goBack(): boolean {
  if (shownRow.value) {
    isCursorInLists.value = true
    cursorName.value = shownRow.value.name
    closeRow()
    return true
  }
  if (!isCursorInLists.value && !isPaneOpen.value) {
    return false
  }
  isCursorInLists.value = false
  if (isPaneOpen.value) {
    closePane()
  } else {
    focusList()
  }
  return true
}

function copyTextOf(row: WorkRow): string {
  if (row.thing.kind === 'subtask') {
    return `subtask ${row.label}`
  }
  return row.thing.kind === 'commit' ? shortSha(row.thing.commit.sha) : row.name
}

/** Copies the cursor row's name: `subtask 3`, a commit's hash, an event's or an agent's id; a paper's path. */
export function copyName(): boolean {
  if (cursorRow.value) {
    void copy(copyTextOf(cursorRow.value))
  }
  return Boolean(cursorRow.value)
}

/** Copies the shown paper's path, as the data gives it: from the repository's root. */
export function copyPath(): void {
  if (paperInView.value) {
    void copy(paperInView.value.path)
  }
}

/** Opens the form that closes the work or task in view (`Shift C`) in the pane; the owner chooses done or given up there. */
export function openCloseForm(): boolean {
  const item = workInView.value
  if (!item) {
    return false
  }
  if (item.closed) {
    return sayDeclined(`${workOrTaskNameOf(item)} is closed already.`)
  }
  openFormName.value = 'close'
  return true
}

const DECLINED_MS = 4000
let declinedTimer: ReturnType<typeof setTimeout> | undefined

/** Why the last key did nothing, for a few seconds: what it was for is closed. */
export const declinedWords = ref('')

/** Says for a few seconds why a key did nothing; the press counts as handled. */
export function sayDeclined(words: string): true {
  clearTimeout(declinedTimer)
  declinedWords.value = words
  declinedTimer = setTimeout(() => {
    declinedWords.value = ''
  }, DECLINED_MS)
  return true
}
