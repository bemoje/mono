/** How long ESLint took over the files it linted, in milliseconds. */
export interface LintTimes {
  /** How many files it linted. */
  files: number
  /** Parsing them all. The first file of a project also loads its types. */
  parse: number
  /** Each rule by its name, over all files together. */
  rules: Record<string, number>
}
