export interface CreateDependencyGraphOptions {
  /**
   * The files and directories to start from. Relative paths are resolved against the repo root.
   * Everything they import is followed, also into other workspaces. Defaults to the source directory of every
   * workspace.
   */
  entries?: string[]
  /** Whether to include test files, by their extname prefixes. Defaults to false. */
  includeTests?: boolean
  /**
   * Whether to include the example, benchmark and temp files, by their extname prefixes, which are in the folders it
   * starts from, or are given as entries (a folder of examples is in no source folder). Defaults to false.
   */
  includeExamples?: boolean
  /**
   * Whether to include the files named as config (*.config.*), as the config of a tool written in code is, with what
   * they import: give them as entries too, as they are in no source folder. Defaults to false.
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
