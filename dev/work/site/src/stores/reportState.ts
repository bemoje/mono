import type { SiteReport } from '../../../src/server/siteReports'
import { computed } from 'vue'
import { keepAddressOnShownRow } from './keepAddressOnShownRow'
import { lookAtReports } from './reportData'
import { makeReports } from './reportData'
import { place } from './placeState'
import { refreshReports } from './reportData'
import { reports } from './reportData'
import { rowCursor } from '../utils/rowCursor'
import { selectName } from './placeState'
import { selectedName } from './placeState'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

// The server finds the state of the repo at most twice a minute: it is asked
// more often, so that it does so soon after it may
const LOOK_EVERY_MS = 10_000

const { copied, failed, copy } = useCopy()

/** What was last copied, for a moment; and that the browser refused it, for a few seconds. */
export { copied, failed as copyFailed }

/** The rows of the list, by the kind of each. */
export const shownRows = computed(() => {
  return reports.value ?? []
})

/** The selected report; the top one while the address names none. */
export const selectedReport = computed<SiteReport | undefined>(() => {
  return (
    shownRows.value.find((report) => {
      return report.name === selectedName.value
    }) ?? shownRows.value[0]
  )
})

const cursor = rowCursor<SiteReport>({
  rows: () => {
    return shownRows.value
  },
  groupOf: (report) => {
    return report.kind
  },
  current: () => {
    return selectedReport.value
  },
  choose: selectName,
})

/** The next row, or the one before; and the first row of the next group, or of the one before. */
export const { moveBy, moveByGroup } = cursor

/** Copies the selected report's name. */
export function copyName(): boolean {
  const report = selectedReport.value
  if (report) {
    void copy(report.name)
  }
  return Boolean(report)
}

/** Makes the selected report again, or a slow one for the first time; declines for an asked one. */
export function makeSelected(): boolean {
  const report = selectedReport.value
  if (!report || report.kind === 'asked') {
    return false
  }
  void makeReports([report.name])
  return true
}

/** Makes every stored report again. */
export function makeAll(): void {
  void makeReports([])
}

function selectedReportName(): string | undefined {
  return selectedReport.value?.name
}

// Looks only while the tab is seen
function lookWhenSeen(): void {
  if (document.visibilityState === 'visible') {
    const shown = selectedReportName()
    void lookAtReports(shown ? { shown } : {})
  }
}

/**
 * Opens the Reports place: the server makes what is due, and is told while the tab is seen, until the returned
 * function is called.
 */
export function followReports(): () => void {
  let stopShown: (() => void) | undefined
  let isStopped = false
  const open = async (): Promise<void> => {
    // Read first: the look says which report is shown
    await refreshReports()
    const shown = selectedReportName()
    await lookAtReports({ opened: true, ...(shown ? { shown } : {}) })
    if (!isStopped) {
      stopShown = watch(selectedReportName, lookWhenSeen)
    }
  }
  void open()
  const timer = setInterval(lookWhenSeen, LOOK_EVERY_MS)
  document.addEventListener('visibilitychange', lookWhenSeen)
  return () => {
    isStopped = true
    stopShown?.()
    clearInterval(timer)
    document.removeEventListener('visibilitychange', lookWhenSeen)
  }
}

keepAddressOnShownRow({
  isInView: () => {
    return place.value === 'reports'
  },
  addressName: () => {
    return selectedName.value
  },
  shownRows: () => {
    return shownRows.value
  },
  selectedRow: () => {
    return selectedReport.value
  },
})
