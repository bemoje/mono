import type { RunNote } from '../types/RunNote'
import type { RunReport } from '../types/RunReport'

/** What one round of a run reports: the report of a run without its later rounds, with what it noted. */
export type RoundReport = Omit<RunReport, 'reruns'> & {
  /** Each file written in the round after a task that what is declared puts before its writer had read it. */
  readonly notes: readonly RunNote[]
}
