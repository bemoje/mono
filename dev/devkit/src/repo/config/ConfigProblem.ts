/**
 * Something in the config of a repo that a reader of it could not take: a key it does not know, or a value of the
 * wrong form. The reader leaves it out, goes on as if it were not there, and returns the problem with what it read; the
 * caller decides what to print. A config never ends a command. A check that is asked to be strict lists every problem and fails.
 */
export interface ConfigProblem {
  /** The file, as a path from the repo root. */
  file: string
  /** The key in the file, with a dot between a key and one inside it. */
  key: string
  /** One line to print as a warning: it names the file, the key, and what is unknown or what was expected. */
  message: string
}
