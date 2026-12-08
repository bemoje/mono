export type BuildIndexStats = {
  filesIndexed: number
  keywordsIndexed: number
  fileRefsIndexed: number
  fileTypes: Record<string, number>
}
