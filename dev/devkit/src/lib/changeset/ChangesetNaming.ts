/** A changeset that names a package. */
export interface ChangesetNaming {
  file: string
  /** The bump it asks for. */
  bump: 'patch' | 'minor' | 'major'
  /** The commit that added the file, or '' when it is not committed yet. */
  added: string
}
