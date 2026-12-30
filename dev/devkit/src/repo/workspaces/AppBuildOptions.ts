/** How an app is built: what its package.json sets for that, with the defaults for what it does not set. */
export interface AppBuildOptions {
  /** The app's dependencies go into the bundle too, all but the external ones. Default: false, all stay out. */
  bundleDependencies: boolean
  /** Dependencies that stay outside the bundle, and that the published package lists. */
  external: string[]
  /** Packages that the bundle imports only where they happen to be installed: not bundled, and not listed. */
  optionalImport: string[]
  /**
   * Files of the app's directory that are published as they are, by relative paths that stay in it, each named once and
   * none where the build writes a file of its own.
   */
  copy: string[]
  /** Names of the bin beside that of the app's directory, which start the same file. */
  binAliases: string[]
}
