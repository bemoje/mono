// The errors of a run that failed, or that found no git, by name: the site
// takes in what asks git, and execa runs in node alone
const NAMES_OF_A_FAILED_RUN: ReadonlySet<string> = new Set([
  'ExecaError',
  'ExecaSyncError',
  'ProgramNotFoundError',
])

/** Whether git failed or is not there, and not the code that ran it. */
export function isGitFailure(error: unknown): boolean {
  return error instanceof Error && NAMES_OF_A_FAILED_RUN.has(error.name)
}
