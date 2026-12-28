/**
 * A module of a lib that is a subpath of the published package, and that the build makes a file of its own. The paths
 * of its built files are in the build folder of the lib.
 */
export interface LibEntry {
  /** The subpath, as in the `exports` of a package.json: `.` for the index, `./filter`. */
  subpath: string
  /** `side-effect`: loaded for what it does, it exports nothing (`getLibSideEffectEntries`). */
  kind: 'index' | 'value' | 'type' | 'side-effect'
  /** Its source file, from the folder of the lib: `./src/filter.ts`. */
  source: string
  /** Its path in the folder of the built code, without the extension: `filter`, `types/SortOrder`. */
  name: string
  /** Its built code: `lib/filter.js`. A type has a file too, with nothing in it. */
  code: string
  /** Its built declaration file: `lib/filter.d.ts`. */
  types: string
  /** The source map of its built code: `lib/filter.js.map`. */
  sourceMap: string
}
