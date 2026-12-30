/**
 * A module of a lib that is a subpath of the published package, and that the build makes a file of its own. The paths
 * of its built files are in the build directory of the lib.
 */
export interface LibEntry {
  /** The subpath, as in the `exports` of a package.json: `.` for the index, a dot, a slash and the name for another. */
  subpath: string
  /** A side-effect entry is loaded for what it does: it exports nothing. */
  kind: 'index' | 'value' | 'type' | 'side-effect'
  /** Its source file, as a path from the directory of the lib that starts with a dot and a slash. */
  source: string
  /** Its path in the directory of the built code, without the extension; a type has the directory of types in front. */
  name: string
  /** Its built code, from the directory of the lib. A type has a file too, with nothing in it. */
  code: string
  /** Its built declaration file, from the directory of the lib. */
  types: string
}
