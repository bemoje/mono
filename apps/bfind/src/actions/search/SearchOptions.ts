/** The options of a search, as what is typed in its prompt gives them. */
export type SearchOptions = {
  /**
   * globs that each must match the path of a file: one without wildcards is found anywhere in it, and none with `!`
   * before it may match
   */
  filepath?: string[]
  /** globs that each must match the name of a file, by the same rules as the globs of the path */
  basename?: string[]
  /** regexes that each must match the content of a file, plain or `/regex/flags` */
  text?: string[]
  /** show after each path the line and column of the first match of the first regex of the content, if there is one */
  lineNumbers?: boolean
  /** the directory to search, as written: `.` is the current working directory */
  cwd?: string
  /** show the paths relative to the current working directory, and search only it when no directory is given */
  relative?: boolean
  /** the extensions of the files to search, with or without the dot, all when none; not those with `!` */
  ext?: string[]
  /** the actions that enter in the prompt does with the files selected, without asking, as typed */
  action?: string[]
  /** search in the prompt, as when it is not said; `false`: search once and print the paths */
  interactive?: boolean
}
