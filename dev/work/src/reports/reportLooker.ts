import type { Looked } from './isReportStale'
import type { RepoState } from '@bemoje/devkit/src/lib/report/RepoState'

const MIN_MS_BETWEEN_LOOKS = 30_000

/** The looks at the state of the repo, the last one kept. */
export type ReportLooker = {
  readonly last: () => Looked | undefined
  /**
   * Finds the state at most twice a minute, but always on opening the place.
   *
   * @returns Whether every report that is due is to be made now, not only the one shown: on opening, and once the
   *   state was the same at two looks in a row.
   */
  readonly look: (how: { readonly isOpened: boolean; readonly now: number }) => boolean
}

/** A state of the repo as one text: another text is another state. */
export function stateKeyOf({ tree, commit, ignored }: RepoState): string {
  return `${tree} ${commit} ${ignored}`
}

/** The looks at the state that `findState` finds. */
export function reportLooker(findState: () => RepoState): ReportLooker {
  let last: Looked | undefined
  return {
    last: () => {
      return last
    },
    look({ isOpened, now }) {
      if (!isOpened && last && now - last.at < MIN_MS_BETWEEN_LOOKS) {
        return false
      }
      const state = findState()
      const isSettled = last !== undefined && stateKeyOf(last.state) === stateKeyOf(state)
      last = { state, at: now }
      return isOpened || isSettled
    },
  }
}
