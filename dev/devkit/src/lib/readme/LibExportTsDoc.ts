/** An export of a lib with its TSDoc summary (`getLibsExportsTsDoc`). */
export interface LibExportTsDoc {
  /** The directory name of the lib, e.g. 'string'. */
  lib: string
  /** The name it is exported by. */
  name: string
  /** The file named after it, or else the one that declares it, as a path from the repo root. */
  filepath: string
  /** Whether it is a type and nothing else. */
  isTypeOnly: boolean
  /** Its TSDoc summary, or undefined when it has none. */
  summary: string | undefined
}
