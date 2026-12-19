/** What each file imports of the repo, as dependency-cruiser read it (`getLintImports`): paths from the root. */
export interface LintImports {
  /** What each file imports of the repo, imports of types included, and the package.json of its workspace. */
  imports: Readonly<Record<string, readonly string[]>>
  /** The files whose imports are not all known: not in the import graph, or with an import that does not resolve. */
  unknown: readonly string[]
  /** The hash of every file the imports were read from (`hashOfFile`), by its path. */
  hashes: Readonly<Record<string, string>>
}
