/** A tag of the repo, with the files of the repo that have it. */
export interface ReportedTag {
  name: string
  /** What it means, as its definition says, or as devkit says of a tag it provides. */
  what: string | null
  /** Its definition as the repo config writes it, or, for one devkit provides, the globs devkit made. */
  definition: string
  /** Whether devkit provides it, and the repo config does not write it. */
  isProvided: boolean
  /** The files devkit makes a tag it provides from (.gitignore for the tag of what git ignores). */
  readFrom: string[]
  files: string[]
}
