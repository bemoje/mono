/** What a function of {@link FileGlobs} is given. Part of the design leaves room for more (a workspace). */
export type GlobScope = {
  /** The root of the run, absolute, with forward slashes. */
  readonly root: string
}
