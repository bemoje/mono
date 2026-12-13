/**
 * Something a plan tells beside its tasks.
 *
 * - `'matchesNoFile'`: a glob of the `inputFiles` or `configFiles` of `task` matches no file. Not a refusal: a task of
 *   the run may be about to write it, but it may be a typo.
 * - `'mayRunAgain'`: `task` reads `file`, which `writer` may write, and what is declared puts `writer` after `task`:
 *   when it does write it, `task` runs again in a next round.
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
