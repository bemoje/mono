/** Why a build was left out. */
type SkipReason = 'dist is current' | 'private' | 'version already on npm'

/** What became of the build of one workspace. */
export type BuildOutcome = { status: 'built' } | { status: 'skipped'; reason: SkipReason } | { status: 'failed' }
