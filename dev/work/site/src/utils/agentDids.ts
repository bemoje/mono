/** The most doings its pane lists before "see all". */
export const SHOWN_DIDS_MAX = 5

/** The newest of `dids` (newest first) up to the most a pane lists, or all of them. */
export function shownDids<Did>(dids: readonly Did[], isAll: boolean): readonly Did[] {
  return isAll ? dids : dids.slice(0, SHOWN_DIDS_MAX)
}
