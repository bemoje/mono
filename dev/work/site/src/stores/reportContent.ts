import type { SiteAskedReport } from '../../../src/server/siteReports'
import type { StoredReport } from '../../../src/server/siteReports'
import type { TableView } from '../utils/reportTable'
import { failureWords } from '../api/requestFailure'
import { fetchAskedReport } from '../api/siteApi'
import { fetchStoredReport } from '../api/siteApi'
import { isRequestFailure } from '../api/requestFailure'
import { isRequestTimeout } from '../api/requestFailure'
import { reactive } from 'vue'
import { ref } from 'vue'
import { selectedReport } from './reportState'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/fn/toError'
import { watch } from 'vue'

/** How an asked report stands: waiting for its rows, answered, or refused. */
export type Asked =
  | { readonly state: 'asking' }
  | { readonly state: 'answered'; readonly answer: SiteAskedReport }
  | { readonly state: 'failed'; readonly said: string }

/** The stored report last read; it may be another's than the selected one, until that one's is read. */
export const storedContent = shallowRef<StoredReport>()
/** Why it could not be read; empty when it could. */
export const storedFailure = ref('')

/** What the reader typed for each asked report, and what became of it, by name: kept in memory only. */
export const inputs = reactive<Record<string, string>>({})
/** How each asked report stands, by name. */
export const asked = reactive<Record<string, Asked>>({})

/** How each report's table is filtered and sorted, by name. */
export const views = reactive<Record<string, TableView>>({})

/** Narrows a report's table to the rows with these words. */
export function setTableWords(name: string, words: string): void {
  viewOf(name).words = words
}

function viewOf(name: string): TableView {
  return (views[name] ??= { words: '' })
}

/** Sorts a report's table by a column: a second time, the other way round. */
export function sortByColumn(name: string, column: string): void {
  const view = viewOf(name)
  view.sort = { column, isDescending: view.sort?.column === column && !view.sort.isDescending }
}

async function readStored(name: string): Promise<void> {
  try {
    const report = await fetchStoredReport(name)
    if (selectedReport.value?.name === name) {
      storedContent.value = report
      storedFailure.value = ''
    }
  } catch (thrown) {
    if (!isRequestFailure(thrown)) {
      throw toError(thrown)
    }
    if (selectedReport.value?.name === name) {
      storedFailure.value = failureWords(thrown)
    }
  }
}

/** Sends the input of an asked report, and keeps what comes of it. */
export async function sendInput(name: string): Promise<void> {
  const input = inputs[name]?.trim()
  if (!input || asked[name]?.state === 'asking') {
    return
  }
  asked[name] = { state: 'asking' }
  try {
    asked[name] = { state: 'answered', answer: await fetchAskedReport(name, input) }
  } catch (thrown) {
    if (!isRequestFailure(thrown)) {
      throw toError(thrown)
    }
    const said = isRequestTimeout(thrown) ? 'the report took too long' : failureWords(thrown)
    asked[name] = { state: 'failed', said }
  }
}

// Read again each time a new one landed
watch(
  [
    () => {
      return selectedReport.value?.name
    },
    () => {
      return selectedReport.value?.madeAt
    },
  ],
  ([name, madeAt]) => {
    storedFailure.value = ''
    if (name && madeAt) {
      void readStored(name)
    }
  },
  { immediate: true }
)
