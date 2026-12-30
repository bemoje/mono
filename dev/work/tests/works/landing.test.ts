import type { DefinedSubtask } from '../../src/works/workDefinition'
import type { LandFacts } from '../../src/works/landing'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isLanded } from '../../src/works/landing'
import { it } from 'vitest'
import { landRefusal } from '../../src/works/landing'
import { storedEvent } from '../helpers/fixtures'
import { WRITTEN_AT } from '../helpers/fixtures'

const WORK = 'w-1-a-work'

const gate: DefinedSubtask = { n: 2, title: 'Prepush', kind: 'gate', gate: 'prepush' }

/** A work that may land: its build done, its gate left to the landing. */
const facts: LandFacts = {
  handle: WORK,
  stage: { kind: 'subtask', subtask: gate, isRunByLanding: true },
  subtasks: [
    { kind: 'build', state: 'done' },
    { kind: 'gate', state: 'todo' },
  ],
  running: [],
  hasBranch: true,
  worktree: { branch: WORK, uncommitted: [] },
  mainBranch: 'dev',
  missing: [],
}

const refusalWith = (other: Partial<LandFacts>) => {
  return landRefusal({ ...facts, ...other })
}

describe(landRefusal.name, () => {
  it('should let a work through whose subtasks are done but for its gates', () => {
    expect(landRefusal(facts)).toBeUndefined()
    expect(refusalWith({ stage: { kind: 'ready-to-land' } })).toBeUndefined()
  })

  it('should refuse a held work, one with no definition, and one with a subtask not done, saying what it owes', () => {
    expect(refusalWith({ stage: { kind: 'on-hold', until: 'the release' } })).toContain('the release')
    expect(refusalWith({ stage: { kind: 'no-definition', problems: ['no subtask'] } })).toContain('no subtask')
    const build: DefinedSubtask = { n: 1, title: 'One', kind: 'build', model: 'opus' }
    const owing = refusalWith({
      stage: { kind: 'subtask', subtask: build },
      subtasks: [{ kind: 'build', state: 'now' }],
    })
    expect(owing).toContain('it owes subtask 1 (build), One')
  })

  it('should refuse while an agent of the work runs, naming it, and while a gate runs in its worktree', () => {
    expect(refusalWith({ running: ['subtask-1 a1'] })).toContain('its agent subtask-1 a1 is running')
    expect(refusalWith({ gate: 'precommit' })).toContain('yarn precommit is running in its worktree')
  })

  it('should refuse with no branch, with no worktree, and with a worktree on another branch', () => {
    expect(refusalWith({ hasBranch: false })).toContain(`yarn work close ${WORK} closes it`)
    const { worktree: _worktree, ...gone } = facts
    expect(landRefusal(gone)).toContain(`git worktree add .claude/worktrees/${WORK} ${WORK}`)
    expect(refusalWith({ worktree: { branch: 'side', uncommitted: [] } })).toContain(
      `its worktree is on side, not on ${WORK}`
    )
  })

  it('should refuse an unfinished rebase before the files that are not committed, and name the brief that resolves it', () => {
    const refusal = refusalWith({ worktree: { branch: '', unfinished: 'rebase', uncommitted: ['a.txt'] } })
    expect(refusal).toContain('a rebase is unfinished')
    expect(refusal).toContain(`Work: ${WORK}.rebase`)
    expect(refusal).not.toContain('is not clean')
  })

  it('should refuse a worktree that is not clean, naming its files', () => {
    expect(refusalWith({ worktree: { branch: WORK, uncommitted: ['a.txt', 'b.txt'] } })).toContain(
      'is not clean: commit these, or take them out:\n  a.txt\n  b.txt'
    )
  })

  it('should refuse a main checkout that is not on dev, and a dev that lacks commits of the origin', () => {
    expect(refusalWith({ mainBranch: 'main' })).toContain('the main checkout is on main, not on dev')
    expect(refusalWith({ missing: ['abc1234 theirs'] })).toContain('pull them, as /push says:\n  abc1234 theirs')
  })
})

describe(isLanded.name, () => {
  it('should hold for a recorded landing until a commit is made on its branch, and with its branch gone', () => {
    const events = [storedEvent('1-aaaaaaaa', WRITTEN_AT, { type: 'work-landed', work: WORK, head: 'a' })]
    expect(isLanded(events, WORK, 'in-dev')).toBe(true)
    expect(isLanded(events, WORK, 'gone')).toBe(true)
    expect(isLanded(events, WORK, 'ahead')).toBe(false)
    expect(isLanded(events, 'w-2-other', 'gone')).toBe(false)
    expect(isLanded([], WORK, 'in-dev')).toBe(false)
  })
})
