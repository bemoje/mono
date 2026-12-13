import type { ImportGraph } from '../types/ImportGraph'
import type { Plan } from '../types/Plan'
import type { PrintLine } from './PrintLine'
import type { TaskFilesNow } from '../types/TaskFilesNow'
import type { TaskRecord } from '../types/TaskRecord'
import type { runHashCache } from './runHashCache'

/** What a run is made with, its options resolved. */
export type TaskRunOptions = {
  readonly plan: Plan
  readonly record: TaskRecord
  /** Absolute. */
  readonly recordFile: string
  readonly ignore: readonly string[]
  readonly concurrency: number
  readonly stopGracePeriodMs: number
  readonly hashCache: ReturnType<typeof runHashCache>
  readonly importGraph: ImportGraph | undefined
  readonly getImportGraph: (() => ImportGraph | Promise<ImportGraph>) | undefined
  readonly stopSignal: AbortSignal | undefined
  readonly print: PrintLine
  readonly formatPrefix: ((name: string) => string) | undefined
  /** The tasks this round may run; the others are skipped at their turn, undecided. Undefined: all of them. */
  readonly mayRun: ReadonlySet<string> | undefined
  /** What each task read at its last turn in the round before; undefined in the first. */
  readonly lastSeen: ReadonlyMap<string, TaskFilesNow> | undefined
  /** A task wrote files since the import graph was last asked for. */
  readonly isGraphStale: boolean
}
