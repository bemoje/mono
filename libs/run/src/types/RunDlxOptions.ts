import type { RunPkgScriptOptions } from './RunPkgScriptOptions'

/**
 * The options of a run of a package that is not installed: those of a run of a script of the package.json, and the
 * choice of its bin.
 */
export type RunDlxOptions = RunPkgScriptOptions & {
  /** Which bin of the package: by default the one named as the package, without its scope. */
  bin?: string
}
