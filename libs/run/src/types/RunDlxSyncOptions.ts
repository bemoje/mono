import type { RunPkgScriptSyncOptions } from './RunPkgScriptSyncOptions'

/**
 * The options of a synchronous run of a package that is not installed: those of a synchronous run of a script of the
 * package.json, and the choice of its bin.
 */
export type RunDlxSyncOptions = RunPkgScriptSyncOptions & {
  /** Which bin of the package: by default the one named as the package, without its scope. */
  bin?: string
}
