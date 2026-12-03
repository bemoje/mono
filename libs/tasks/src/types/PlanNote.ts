/**
 * Something a plan tells beside its tasks. `'matchesNoFile'`: a glob of the `inputFiles` or `configFiles` of `task`
 * matches no file. Not a refusal: a task of the run may be about to write it, but it may be a typo.
 */
export type PlanNote = {
  readonly kind: 'matchesNoFile'
  readonly task: string
  readonly option: 'inputFiles' | 'configFiles'
  readonly glob: string
}
