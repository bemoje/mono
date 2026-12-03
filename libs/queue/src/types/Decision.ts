/**
 * What a task's turn decides before it runs: run it (with why, when that is worth telling), or skip it for the reason
 * given.
 */
export type Decision = { readonly shouldRun: true; readonly runReason?: string } | { readonly skipReason: string }
