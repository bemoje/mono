export type BuildIndexStats = {
  filesIndexed: number
  /** how many files have each extension, lower case: `''` for those without one */
  fileExtensions: Record<string, number>
}
