/** Why one task of a plan runs after another. */
export type PlanEdge = {
  /** The task that comes first. */
  readonly before: string
  /** The task that comes after it. */
  readonly after: string
  /**
   * `'dependsOn'`: `after` depends on `before`. `'teardown'`: `after` is a teardown of `teardownOf`, and `before` is
   * that task or one in the run that depends on it. `'after'`: `after` names `before` in its option `after` (or, with
   * fix on, in `fixable.after`). `'writesWhatItReads'`: `before` writes `file`, which `after` reads, and nothing
   * declared orders the two. `'writesEachOther'`: so too, and `after` writes what `before` reads: it only keeps them
   * apart, and `after` runs however `before` ended.
   */
  readonly kind: 'dependsOn' | 'teardown' | 'after' | 'writesWhatItReads' | 'writesEachOther'
  /** For `'teardown'`: the task that names it as its teardown. */
  readonly teardownOf?: string
  /** For `'writesWhatItReads'` and `'writesEachOther'`: a file that `before` writes and `after` reads, found on disk. */
  readonly file?: string
}
