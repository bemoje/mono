import type { SyncOptions } from 'execa'

/**
 * The options of `runProgramSync`: execa's synchronous options, and `ctrlC` as `runProgram` takes it, except
 * `'parent'`: a synchronous child is in the process group of this process (on Windows in its console). No `onLine`: no
 * line can be told before the child has ended. No `background`: it waits for the child.
 */
export type RunProgramSyncOptions = SyncOptions & {
  ctrlC?: 'child' | 'both'
  /** @deprecated Not taken: no line can be told before a synchronous child has ended. */
  onLine?: never
  /** @deprecated Not taken: a synchronous run waits for its child. */
  background?: never
}
