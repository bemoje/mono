/** How the tests that changes affect are selected. */
export type TestSelectionOptions = {
  /** What each file imports. Defaults to what the dependency graph of the whole repo says. */
  imports?: ReadonlyMap<string, readonly string[]>
}
