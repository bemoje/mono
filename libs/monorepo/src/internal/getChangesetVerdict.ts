import type { ChangesetVerdict } from '../types/ChangesetVerdict'

/**
 * The verdict of a workspace, or undefined when there is nothing to say. A changeset or a bump by hand is accounted
 * for before a mark is looked at: a mark only ever turns `NEEDS A CHANGESET` into `ok: seen`.
 */
export function getChangesetVerdict(facts: {
  doubleBump: boolean
  named: boolean
  bumpedByHand: boolean
  unreleased: boolean
  seen: boolean
}): ChangesetVerdict | undefined {
  if (facts.doubleBump) {
    return 'DOUBLE BUMP'
  }
  if (facts.named) {
    return 'ok: changeset'
  }
  if (facts.bumpedByHand) {
    return 'ok: bumped by hand'
  }
  if (!facts.unreleased) {
    return undefined
  }
  return facts.seen ? 'ok: seen' : 'NEEDS A CHANGESET'
}
