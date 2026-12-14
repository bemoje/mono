/** An agent's doings, as its pane lists them. */

/** The most doings its pane lists before "see all". */
export const SHOWN_DIDS_MAX = 5

/** The newest `SHOWN_DIDS_MAX` of `dids` (newest first), or all of them. */
export function shownDids<Did>(dids: readonly Did[], isAll: boolean): readonly Did[] {
  return isAll ? dids : dids.slice(0, SHOWN_DIDS_MAX)
}
