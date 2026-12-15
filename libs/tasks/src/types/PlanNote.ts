/**
 * Something a plan tells beside its tasks.
 *
 * - `'matchesNoFile'`: a glob of the `inputFiles` or `configFiles` of `task` matches no file. Not a refusal: a task of
 *   the run may be about to write it, but it may be a typo.
 * - `'mayRunAgain'`: `task` reads `file`, which `writer` may write, and what is declared, or the order of two tasks
 *   that each write what the other reads, puts `writer` after `task`: when it does write it, `task` runs again in a
 *   next round.
 * - `'runsBeforeWriters'`: `task` runs before `writers`, as each writes what it reads (`file`, of the first) and reads
 *   what it writes, and nothing declares their order. A warning: `task` may have to come last.
 */
export type PlanNote =
  | {
      readonly kind: 'matchesNoFile'
      readonly task: string
      readonly option: 'inputFiles' | 'configFiles'
      readonly glob: string
    }
  | {
      readonly kind: 'mayRunAgain'
      readonly task: string
      readonly writer: string
      readonly file: string
    }
  | {
      readonly kind: 'runsBeforeWriters'
      readonly task: string
      readonly writers: readonly string[]
      readonly file: string
    }
