export type BuildIndexStats = {
  filesIndexed: number
  /** how many files have each extension, lower case: `''` for those without one. Only when they are counted */
  fileExtensions?: Record<string, number>
}
