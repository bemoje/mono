import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of `runPkgScriptSync`: those of `runFileSync`, but `nodePath` and `nodeOptions`. */
export type RunPkgScriptSyncOptions = RunFileSyncOptions & WithoutNodeChildOptions
