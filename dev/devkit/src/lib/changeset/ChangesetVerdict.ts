/** What the changeset status says of a published workspace. */
export type ChangesetVerdict =
  'DOUBLE BUMP' | 'NEEDS A CHANGESET' | 'ok: bumped by hand' | 'ok: changeset' | 'ok: seen'
