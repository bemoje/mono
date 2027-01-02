/** What decides which files an index holds: the options of `bfind index`. */
export type IndexSettings = {
  include: string[]
  withoutDefaultInclude?: boolean
  includePATH?: boolean
  ignore: string[]
  ignoreRegex: string[]
  ignoredByDefaultBefore?: string[]
}
