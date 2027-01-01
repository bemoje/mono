/** What decides which files an index holds: the options of `bfind index`. */
export type IndexSettings = {
  rootdirs: string[]
  rootdirsIncludePath?: boolean
  ignore: string[]
  ignoreRegex: string[]
}
