/**
 * A module of a lib that is imported for what it does when it loads, not for an export (`getLibSideEffectEntries`).
 * The paths of its built files are in the build folder of the lib.
 */
export interface LibSideEffectEntry {
  /** The name of its file, and of its subpath: `<lib>/<name>`. */
  name: string
  /** Its source file, as the `sideEffects` of the lib's package.json names it: `./src/internal/<name>.ts`. */
  source: string
  /** Its built code: `lib/<name>.js`. */
  code: string
  /** Its built declaration file: `lib/<name>.d.ts`. */
  types: string
  /** The source map of its built code: `lib/<name>.js.map`. */
  sourceMap: string
}
