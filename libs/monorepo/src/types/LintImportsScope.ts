/** What `getLintImports` reads the imports of: paths from the root. */
export interface LintImportsScope {
  /** The files the linter lints: those it reads the imports of. */
  files: readonly string[]
  /** Every file of the repo. */
  repoFiles: readonly string[]
  /** The files that decide where an import resolves to: the package.json and tsconfig files, what yarn installed. */
  resolving: readonly string[]
}
