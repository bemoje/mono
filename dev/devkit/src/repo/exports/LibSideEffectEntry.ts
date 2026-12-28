/** A module of a lib that is imported for what it does when it loads, not for an export (`getLibSideEffectEntries`). */
export interface LibSideEffectEntry {
  /** The name of its file, and of its subpath: `<lib>/<name>`. */
  name: string
  /** Its source file, as the `sideEffects` of the lib's package.json names it: `./src/internal/<name>.ts`. */
  source: string
}
