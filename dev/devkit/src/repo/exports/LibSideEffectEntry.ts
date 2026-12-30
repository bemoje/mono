/** A module of a lib that is imported for what it does when it loads, not for an export. */
export interface LibSideEffectEntry {
  /** The name of its file, and of its subpath: `<lib>/<name>`. */
  name: string
  /**
   * Its source file, as the list of files with side effects in the lib's package.json names it: from the directory of the
   * lib, with a dot and a slash in front.
   */
  source: string
}
