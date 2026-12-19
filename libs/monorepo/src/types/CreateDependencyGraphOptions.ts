/**
 * Options of `createDependencyGraph`.
 */
export interface CreateDependencyGraphOptions {
  /**
   * The files and directories to start from. Relative paths are resolved against the repo root.
   * Everything they import is followed, also into other workspaces. Defaults to the 'src' directory of every
   * workspace (`getWorkspaceSrcDirpaths`).
   */
  entries?: string[]
  /** Whether to include test files (`extnamePrefixes.tests` of repo.config.ts). Defaults to false. */
  includeTests?: boolean
  /**
   * Whether to include the example, benchmark and temp files (`extnamePrefixes` of repo.config.ts), which are in the
   * folders it starts from, or are given in `entries` (an `examples` folder is in no src folder). Defaults to false.
   */
  includeExamples?: boolean
  /**
   * Whether to include the files named as config (*.config.*), which a config of code
   * is (eslint.config.ts), with what they import: give them in `entries` too, as they are in no src folder. Defaults
   * to false.
   */
  includeConfigs?: boolean
  /**
   * Whether to include the files of every extname prefix (examples, benchmarks, declarations, tests, configs): every
   * file the entries name or import. Defaults to false.
   */
  includeEveryPrefix?: boolean
  /**
   * Whether to follow imports into the packages in node_modules too. Their files are then modules of the graph,
   * without a workspace. Defaults to false.
   */
  followPackages?: boolean
  /**
   * How deep imports are followed from the entries: 1 for what the entries import and no further. Defaults to no
   * limit.
   */
  maxDepth?: number
  /**
   * Whom the imports of packages are resolved for. Defaults to 'node': the conditions import, require, node, default
   * and types. 'browser' resolves as a browser bundler does: the conditions browser, import and default, the main
   * fields browser, module and main, and the aliases of the browser field.
   */
  resolveFor?: 'node' | 'browser'
}
