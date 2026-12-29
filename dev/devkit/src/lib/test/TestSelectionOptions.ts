/** The options of `getTestsDependentOnChangesSinceLastCommit` and `getTestsDependentOnChangesSinceBaseCommit`. */
export interface TestSelectionOptions {
  /** What each file imports, as `getImportDependencyGraph` gives it. Defaults to that of `getDependencyGraphFull`. */
  imports?: ReadonlyMap<string, readonly string[]>
}
