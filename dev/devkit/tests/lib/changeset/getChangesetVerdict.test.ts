import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangesetVerdict } from '../../../src/lib/changeset/getChangesetVerdict'
import { it } from 'vitest'

const none = { doubleBump: false, named: false, bumpedByHand: false, unreleased: true, seen: false }

describe(getChangesetVerdict.name, () => {
  it('should say ok: seen only for unreleased changes that a mark covers', () => {
    expect(getChangesetVerdict({ ...none, seen: true })).toBe('ok: seen')
    expect(getChangesetVerdict(none)).toBe('NEEDS A CHANGESET')
  })

  it('should not let a mark change what a changeset or a bump by hand says', () => {
    expect(getChangesetVerdict({ ...none, seen: true, named: true })).toBe('ok: changeset')
    expect(getChangesetVerdict({ ...none, seen: true, bumpedByHand: true })).toBe('ok: bumped by hand')
    expect(getChangesetVerdict({ ...none, seen: true, named: true, doubleBump: true })).toBe('DOUBLE BUMP')
  })
})
