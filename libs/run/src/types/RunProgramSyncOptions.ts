import type { SyncOptions } from 'execa'

/**
 * The options of `runProgramSync`: execa's synchronous options, and `ctrlC` as `runProgram` takes it, except
 * `'parent'`: a synchronous child is in the process group of this process (on Windows in its console). No `onLine`: no
 * line can be told before the child has ended.
 */
export type RunProgramSyncOptions = SyncOptions & { ctrlC?: 'child' | 'both'; onLine?: never }
