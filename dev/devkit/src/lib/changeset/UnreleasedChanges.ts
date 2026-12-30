/** What of a workspace is not in its last release. */
export interface UnreleasedChanges {
  /** The commit of its last release (`findReleaseCommit`), or '' when it has none. */
  versionCommit: string
  /** The files of its own src folder that a build publishes and that changed, as paths from the repo root. */
  ownSrc: string[]
  /** Its example files that changed, as paths from the repo root. */
  ownExamples: string[]
  /** The other files of its folder that its build reads and that changed, as paths in the folder. */
  ownFiles: string[]
  /** All the files of its own that changed, as paths from the repo root. */
  changedFiles: string[]
  /** The fields of its package.json that reach the published one, and its build settings (devkit.build), that changed. */
  packageFields: string[]
  /**
   * Of an app: the libs it carries in its bundle that changed, with how many src files (none that a mark of the lib
   * covers) and whether their dependencies did.
   */
  bundled: { lib: string; files: number; dependencies: boolean }[]
}
