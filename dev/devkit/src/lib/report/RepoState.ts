/** What the repo was when reports were made of it: a report of another state is out of date. */
export type RepoState = {
  /** The tree a commit of all that is in the checkout would have. */
  readonly tree: string
  readonly commit: string
  /** The hash of what reports read and git ignores. */
  readonly ignored: string
}
