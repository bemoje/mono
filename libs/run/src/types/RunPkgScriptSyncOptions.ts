import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of `runPkgScriptSync`: those of `runFileSync`, but `nodePath` and `nodeOptions`. */
export type RunPkgScriptSyncOptions = Without<RunFileSyncOptions, WithoutNodeChildOptions>
