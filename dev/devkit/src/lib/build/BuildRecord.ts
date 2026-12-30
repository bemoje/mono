/** What the record of a finished build answers. */
export interface BuildRecord {
  /**
   * The commit that holds every file a build reads exactly as it is on disk: HEAD, when git sees no change in them.
   * Nothing when one of them is changed or new, and nothing where git cannot be asked. Ask before the build reads
   * anything, and save the answer when the build is done.
   */
  commitOfInputs(): string | undefined
  /** Whether the finished build is a build of the files as they are now, and has every file it wrote. */
  isCurrent(): boolean
  /**
   * Leaves the commit and the list of the built files in the finished build, when the files are at that same commit
   * after the build: a file that changed while the build ran may or may not be in it. Call it when the build passed and
   * is among the finished builds.
   */
  save(commitBeforeBuild: string | undefined): void
  /** The directories and files the build reads, as paths from the repo root. */
  inputs(): string[]
}
