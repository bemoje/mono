/** An export of a lib, as `checkLibsTsDoc` sees it. */
export interface LibExportTsDoc {
  /** The directory name of the lib, e.g. 'string'. */
  lib: string
  /** The name it is exported by. */
  name: string
  /** The file that declares it, as a path from the repo root. */
  filepath: string
  /** Whether that file is named after it (`<name>.ts`). */
  hasOwnFile: boolean
  /** Its TSDoc summary, or undefined when it has none. */
  summary: string | undefined
}
