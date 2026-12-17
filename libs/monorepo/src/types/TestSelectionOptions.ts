/** The options of `getTestsDependentOnChangesSinceLastCommit` and `getTestsDependentOnChangesSinceLastPush`. */
export interface TestSelectionOptions {
  /** The repo root. Defaults to the root of the repo that contains the current working directory. */
  root?: string
  /** What each file imports, as `getImportDependencyGraph` gives it. Defaults to that of `getDependencyGraphFull`. */
  imports?: ReadonlyMap<string, readonly string[]>
}
