/** What the report of what changed prints: the changed files, and the tests that a gate runs for them. */
export type ReportedChanges = { files: readonly string[]; tests: string[] }
