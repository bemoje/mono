import type { RunPkgScriptSyncOptions } from './RunPkgScriptSyncOptions'

/** The options of `runDlxSync`: those of `runPkgScriptSync`, and `bin`, as `runDlx` takes it. */
export type RunDlxSyncOptions = RunPkgScriptSyncOptions & { bin?: string }
