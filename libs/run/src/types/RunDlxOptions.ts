import type { RunPkgScriptOptions } from './RunPkgScriptOptions'

/**
 * The options of `runDlx`: those of `runPkgScript`, and `bin`, which bin of the package (by default the one named as
 * the package, without its scope).
 */
export type RunDlxOptions = RunPkgScriptOptions & { bin?: string }
