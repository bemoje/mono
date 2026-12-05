import type { RunOptions } from './RunOptions'
import type { SyncOptions } from 'execa'

/**
 * Execa's synchronous options, and `ctrlC` as `run` takes it, except `'parent'` but for cmd code: see `runSync`. No
 * `onLine`: no line can be told before the child has ended.
 */
export type RunSyncOptions = SyncOptions & Pick<RunOptions, 'ctrlC'> & { onLine?: never }
