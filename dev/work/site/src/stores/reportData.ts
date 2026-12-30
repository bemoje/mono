import type { SiteReport } from '../../../src/server/siteReports'
import type { SiteReports } from '../../../src/server/siteReports'
import { failureWords } from '../api/requestFailure'
import { fetchReports } from '../api/siteApi'
import { isRequestFailure } from '../api/requestFailure'
import { postWrite } from '../api/siteApi'
import { ref } from 'vue'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/fn/toError'

/** Every report with its state, as the server last gave them; none before the first answer. */
export const reports = shallowRef<readonly SiteReport[]>()
/** Why the last request for them failed; empty when it did not. */
export const reportsFailure = ref('')

// Keeps what a request answers, or why it failed. Each route answers every
// report
async function takeReports(request: () => Promise<unknown>): Promise<void> {
  try {
    // The cast holds because each route a request here asks answers so
    reports.value = ((await request()) as SiteReports).reports
    reportsFailure.value = ''
  } catch (thrown) {
    if (!isRequestFailure(thrown)) {
      throw toError(thrown)
    }
    reportsFailure.value = failureWords(thrown)
  }
}

/** Asks the server for the reports again: it only reads. */
export function refreshReports(): Promise<void> {
  return takeReports(fetchReports)
}

/** Says that the place is opened, or still seen, with the report shown: the server makes what is due. */
export function lookAtReports(seen: { readonly opened?: boolean; readonly shown?: string }): Promise<void> {
  return takeReports(() => {
    return postWrite('/api/reports/look', seen)
  })
}

/** Has these made now; no names: every stored one. */
export function makeReports(names: readonly string[]): Promise<void> {
  return takeReports(() => {
    return postWrite('/api/reports/make', { names })
  })
}
