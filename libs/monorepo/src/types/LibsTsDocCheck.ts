import type { LibExportTsDoc } from './LibExportTsDoc'

/** What `checkLibsTsDoc` returns. */
export interface LibsTsDocCheck {
  /** Every export of every lib that is there when the code runs, by lib and then by name. */
  exports: LibExportTsDoc[]
  /** The files of the exports that have a file of their own and no TSDoc summary, sorted. */
  notDocumented: string[]
  /**
   * The exports that have no file of their own, as `<lib path> => <name>.ts`, sorted. An export that is declared in a
   * file with the comment `// @ignore missing-tsdoc-files` is not among them.
   */
  notInDedicatedFile: string[]
}
