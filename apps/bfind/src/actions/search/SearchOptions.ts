/** The options of a search, as the words of its command line and of its prompt give them. */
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
  /** the directory to search, as written: the current working directory when none is, as `.` */
  cwd?: string
  /** show every path absolute, also one below the current working directory */
  absolute?: boolean
  /** the extensions of the files to search, with or without the dot, all when none; not those with `!` */
  ext?: string[]
  /** search in the prompt; else search once */
  interactive?: boolean
  /** open each file found: with this command, or with the app of the OS when it is empty */
  open?: string
  /** print the paths found */
  pipe?: boolean
  /** copy the paths found, or the command of the search, to the clipboard */
  clip?: 'paths' | 'command'
  /** the presets named: what they hold is in the other fields */
  presets?: string[]
}
