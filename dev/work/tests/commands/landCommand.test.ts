import { describe } from 'vitest'
import { landWork } from '../../src/commands/landCommand'
import { it } from 'vitest'

describe(landWork.name, () => {
  it.todo(
    'should rebase, pass the gate, fast-forward dev, push it, remove the worktree and the branch, and close, in that order'
  )
  it.todo('should force nothing')
  it.todo('should do nothing that changes anything when it is refused')
  it.todo('should stop at a rebase in conflict and leave it as it stands')
  it.todo('should stop at a branch with merge commits that lacks a commit of dev, and rebase none that holds dev')
  it.todo('should stop at a gate that fails, and at a push that is refused, and record no landing')
  it.todo('should push the commit the gate passed on, also when dev has got another since')
  it.todo('should run no gate for a tip whose tree has a prepush pass')
  it.todo('should commit what the gate rewrote, and stop when the pass is not of the tip')
  it.todo('should go on where it stopped: after the gate, after the fast-forward, and after the push')
  it.todo('should merge dev into a work the owner reviews, push it, mark its pull request ready, and stop')
  it.todo(
    'should bring dev to the origin once the owner merged, and refuse when the origin lacks a commit of the branch'
  )
})
