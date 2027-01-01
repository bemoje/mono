/** What decides which files an index holds: the options of `bfind index`, and the case of the config. */
export type IndexSettings = {
  rootdirs: string[]
  rootdirsIncludePath?: boolean
  ignoreDirpathsRegex: string[]
  ignoreDirpathsGlob: string[]
  ignoreDirnamesRegex: string[]
  ignoreDirnamesGlob: string[]
  ignoreFilepathsRegex: string[]
  ignoreFilepathsGlob: string[]
  ignoreFilenamesRegex: string[]
  ignoreFilenamesGlob: string[]
  ignoreFileExtensionsRegex: string[]
  ignoreFileExtensionsGlob: string[]
  caseInsensitive?: boolean
}
