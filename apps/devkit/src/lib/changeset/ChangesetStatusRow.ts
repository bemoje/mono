import type { ChangesetNaming } from './ChangesetNaming'
import type { ChangesetVerdict } from './ChangesetVerdict'
import type { UnreleasedChanges } from './UnreleasedChanges'

/** One published workspace that has something unreleased, a changeset, or a version bumped by hand. */
export interface ChangesetStatusRow {
  name: string
  version: string
  verdict: ChangesetVerdict
  unreleased: UnreleasedChanges
  /** The changesets that name it. */
  changesets: ChangesetNaming[]
  /** The changesets that name it and were written before its version was bumped by hand: they would bump it twice. */
  bumpedAfter: ChangesetNaming[]
  /** The version it was bumped from by hand, when the bump is not committed yet. */
  bumpedFrom?: string
  /** The reasons of the marks that cover everything unreleased (`ok: seen`). */
  seen?: string
  /** Nothing of its own changed: it is unreleased only because a lib that it carries changed (an app). */
  bundleOnly: boolean
}
