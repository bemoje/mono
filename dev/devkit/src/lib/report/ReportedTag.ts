/** A tag of the repo, with the files of the repo that have it. */
export interface ReportedTag {
  name: string
  /** What it means, as its `what` says, or as devkit says of a tag it provides. */
  what: string | null
  /** Its definition as repo.config.ts writes it, or, for one devkit provides, the globs devkit made. */
  definition: string
  /** Whether devkit provides it (`RepoProvidedTag`), and repo.config.ts does not write it. */
  isProvided: boolean
  /** The files devkit makes a tag it provides from (.gitignore for `ignored`). */
  readFrom: string[]
  files: string[]
}
