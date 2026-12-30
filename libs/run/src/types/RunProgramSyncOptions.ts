import type { SyncOptions } from 'execa'

/**
 * The options of a synchronous run of a program: execa's synchronous options, and who gets Ctrl+C.
 */
export type RunProgramSyncOptions = SyncOptions & {
  /**
   * As for an asynchronous run, but not `'parent'`: a synchronous child is in the process group of this process (on
   * Windows in its console).
   */
  ctrlC?: 'child' | 'both'
  /** @deprecated Not taken: no line can be told before a synchronous child has ended. */
  onLine?: never
  /** @deprecated Not taken: a synchronous run waits for its child. */
  background?: never
}
