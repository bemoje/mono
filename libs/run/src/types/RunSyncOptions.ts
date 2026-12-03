import type { RunOptions } from './RunOptions'
import type { SyncOptions } from 'execa'

/** Execa's synchronous options, and `ctrlC` as `run` takes it, except `'parent'` off Windows: see `runSync`. */
export type RunSyncOptions = SyncOptions & Pick<RunOptions, 'ctrlC'>
