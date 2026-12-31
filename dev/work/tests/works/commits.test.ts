import type { Commit } from '../../src/works/commits'
import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import type { RunGit } from '../../src/git/runGit'
import { LOG_FIELD_SEPARATOR } from '../../src/works/commits'
import { LOG_RECORD_SEPARATOR } from '../../src/works/commits'
import { WRITTEN_AT } from '../helpers/fixtures'
import { readBranchTips } from '../../src/works/commits'
import { commitsByHandle } from '../../src/works/commits'
import { mergedTipOf } from '../../src/works/commits'
import { readCommits } from '../../src/works/commits'
import { tasksOf } from '../../src/tasks/tasks'
import { workCommit } from '../helpers/fixtures'
import { commitsOfLog } from '../../src/works/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { gatePassesOf } from '../../src/works/gatePasses'
import { lastPassOf } from '../../src/works/gatePasses'
import { gitSaying } from '../helpers/fixtures'
import { storedEvent } from '../helpers/fixtures'
import { valuesOf } from '../helpers/assertions'
import { withPlacedSubtasks } from '../../src/works/commits'

describe(commitsOfLog.name, () => {
  it('reads the Work and Subtask lines as whole lines of the body, and the files and merges', () => {
    const log = gitSaying([
      { subject: 'a', body: 'text\nWork: w-1-x\nSubtask: 3\nCo-Authored-By: me', files: ['a.ts', 'b.ts'] },
      { subject: 'b', body: 'about Subtask: 4 in a sentence\nSubtask: none\nWork: w-2-y', parents: 2 },
      { subject: 'c' },
    ])(['log'], '')
    const [one, two, three] = commitsOfLog(log)
    expect(one).toMatchObject({ work: 'w-1-x', subtask: 3, files: ['a.ts', 'b.ts'], merge: false })
    expect(two).toMatchObject({ work: 'w-2-y', merge: true })
    expect(two?.subtask).toBeUndefined()
    expect([three?.subject, three?.work, three?.subtask]).toEqual(['c', undefined, undefined])
    expect(commitsOfLog('')).toEqual([])
  })
})

describe(readBranchTips.name, () => {
  it('should keep the last of the refs git lists of a handle, ask for both of each, and not ask with no handle', () => {
    const asked: string[][] = []
    const run: RunGit = (args) => {
      asked.push([...args])
      return 'a t refs/remotes/origin/w-1-x\nb u refs/heads/w-1-x\nc v refs/remotes/origin/w-2-y\n'
    }
    expect([...readBranchTips('root', [], run)]).toEqual([])
    expect(asked).toEqual([])
    expect([...readBranchTips('root', ['w-1-x', 'w-2-y'], run)]).toEqual([
      ['w-1-x', { sha: 'b', tree: 'u' }],
      ['w-2-y', { sha: 'c', tree: 'v' }],
    ])
    expect(asked[0]?.slice(-4)).toEqual([
      'refs/heads/w-1-x',
      'refs/remotes/origin/w-1-x',
      'refs/heads/w-2-y',
      'refs/remotes/origin/w-2-y',
    ])
  })
})

describe(withPlacedSubtasks.name, () => {
  it('gives a commit with no Subtask line the subtask of its newest commit-placed, and leaves a Subtask line as it is', () => {
    const placed = (commit: string, subtask?: number) => {
      return storedEvent('e', WRITTEN_AT, { type: 'commit-placed', commit, subtask })
    }
    const events = [placed('abc', 1), placed('abc'), placed('def', 2)]
    const placedSubtasks = withPlacedSubtasks(
      [workCommit('abc123'), workCommit('def456', 5), workCommit('zzz')],
      events
    )
    expect(valuesOf(placedSubtasks, 'subtask')).toEqual(['none', 5, undefined])
    expect(placedSubtasks[0]?.placed).toBe(true)
  })

  it('should give a merge commit no subtask', () => {
    const placed = storedEvent('e', WRITTEN_AT, { type: 'commit-placed', commit: 'abc', subtask: 1 })
    const [merge] = withPlacedSubtasks([{ ...workCommit('abc123'), merge: true }], [placed])
    expect(merge?.subtask).toBeUndefined()
  })
})

describe(mergedTipOf.name, () => {
  const newest = workCommit('newest')
  const tip = { ...workCommit('tip'), parents: ['newest'] }
  const mergeOf = (subject: string, parent = 'tip') => {
    return { ...workCommit('merge'), subject, parents: ['dev', parent], merge: true }
  }
  const tipBy = (merge: Commit) => {
    return mergedTipOf('w-1-x', newest, [merge, tip, newest])?.sha
  }

  it('should be what the merge of the branch merged, as GitHub or git names it', () => {
    expect(tipBy(mergeOf('Merge pull request #46 from bemoje/w-1-x'))).toBe('tip')
    expect(tipBy(mergeOf("Merge branch 'w-1-x'"))).toBe('tip')
    expect(tipBy(mergeOf("Merge branch 'w-1-x' into dev"))).toBe('tip')
    expect(tipBy(mergeOf("Merge remote-tracking branch 'origin/w-1-x' into dev", 'newest'))).toBe('newest')
  })

  it('should be none by a merge into the branch, of another one, or of a tip that does not hold the newest commit', () => {
    expect(tipBy(mergeOf("Merge branch 'dev' into w-1-x"))).toBeUndefined()
    expect(tipBy(mergeOf("Merge branch 'w-1-x' of https://github.com/o/r into w-1-x"))).toBeUndefined()
    expect(tipBy(mergeOf('Merge pull request #46 from bemoje/w-1-xy'))).toBeUndefined()
    expect(tipBy(mergeOf("Merge branch 'w-1-x'", 'elsewhere'))).toBeUndefined()
  })
})

describe('a gate pass with no tree', () => {
  const BEFORE_MERGE = '2026-12-12T10:00:00Z'
  const tip: Commit = { ...workCommit('tip'), at: '2026-12-12T09:00:00Z', parents: ['base'] }
  const merge: Commit = {
    ...workCommit('merge'),
    at: '2026-12-12T11:00:00Z',
    parents: ['tip', 'dev'],
    merge: true,
  }
  const later: Commit = { ...workCommit('later'), at: '2026-12-12T13:00:00Z', parents: ['merge'] }
  const isPassed = (commit: Commit, head: string, at: string) => {
    const pass = storedEvent('e', at, { type: 'gate-passed', gate: 'prepush', head })
    return lastPassOf([commit], [pass], { gate: 'precommit', since: '' }) !== undefined
  }

  it('should be of the commit made on its head after it', () => {
    expect(isPassed(tip, 'base', '2026-12-12T08:00:00Z')).toBe(true)
  })

  it('should be of no merge made after it, nor of a commit after that', () => {
    expect(isPassed(tip, 'tip', BEFORE_MERGE)).toBe(true)
    expect(isPassed(merge, 'tip', BEFORE_MERGE)).toBe(false)
    expect(isPassed(later, 'tip', BEFORE_MERGE)).toBe(false)
  })

  it('should be of the merge it ran on, and of the commit made on that', () => {
    expect(isPassed(merge, 'merge', '2026-12-12T12:00:00Z')).toBe(true)
    expect(isPassed(later, 'merge', '2026-12-12T12:00:00Z')).toBe(true)
  })
})

describe('the commits of a task, and the gate passes of a commit', () => {
  const PARENT = 'p'.repeat(40)
  const [commit] = commitsOfLog(gitSaying([{ subject: 'a', body: 'Work: w-1-x' }])(['log'], ''))
  const passAt = (at: string, head: string) => {
    return storedEvent('e', at, { type: 'gate-passed', gate: 'precommit', head })
  }
  const heads = (...passes: ReturnType<typeof passAt>[]) => {
    return valuesOf(gatePassesOf([commit!], passes), 'head')
  }

  it("should read Task: <handle> as a task's commit and Subtask: N as a subtask's", () => {
    const log = gitSaying([
      { subject: 'a', body: 'Task: t-3-fix' },
      { subject: 'b', body: 'Work: w-1-x\nSubtask: 2' },
    ])(['log'], '')
    const [task, subtask] = commitsOfLog(log)
    expect(task).toMatchObject({ task: 't-3-fix' })
    expect(task?.work).toBeUndefined()
    expect(subtask).toMatchObject({ work: 'w-1-x', subtask: 2 })
  })

  it('should tie a gate pass with no tree to the commit it ran before or on', () => {
    expect(heads(passAt('2026-12-12T09:00:00Z', PARENT), passAt('2026-12-12T09:30:00Z', commit!.sha))).toEqual([
      PARENT,
      commit!.sha,
    ])
    expect(heads(passAt('2026-12-12T09:00:00Z', 'f'.repeat(40)))).toEqual([])
  })

  it('should tie a gate pass with no tree on the parent to a commit made in the same second after it', () => {
    expect(heads(passAt('2026-12-12T10:00:00.500Z', PARENT))).toEqual([PARENT])
    expect(heads(passAt('2026-12-12T10:00:01.000Z', PARENT))).toEqual([])
  })

  it('should leave out the passes at or before `since`, as a task opened after them counts none', () => {
    const passes = [passAt('2026-12-12T09:00:00Z', PARENT), passAt('2026-12-12T09:40:00Z', PARENT)]
    const after = gatePassesOf([commit!], passes, '2026-12-12T09:30:00Z')
    expect(valuesOf(after, 'at')).toEqual(['2026-12-12T09:40:00Z'])
  })
})

describe('the merge commits of a commit', () => {
  const [WORK, OTHER, MERGE, CHILD] = ['a'.repeat(40), 'b'.repeat(40), 'c'.repeat(40), 'd'.repeat(40)] as const
  const logOf = (sha: string, parents: string[], body = '') => {
    const head = [sha, 't', parents.join(' '), '2026-12-12T11:00:00+01:00', 's']
    return `${LOG_RECORD_SEPARATOR}${head.join(LOG_FIELD_SEPARATOR)}${LOG_FIELD_SEPARATOR}${body}\n${LOG_FIELD_SEPARATOR}\n\n`
  }
  const run: RunGit = () => {
    return logOf(MERGE, [WORK, OTHER]) + logOf(CHILD, [WORK]) + logOf(WORK, [OTHER], 'Task: t-1-fix')
  }
  const [task] = tasksOf([
    storedEvent('t', '2026-12-01T00:00:00Z', { type: 'task-opened', task: 't-1-fix', title: 'fix' }),
  ])

  it('should count a pass with no tree on a merge commit that has the commit as first parent, and none on an ordinary child', () => {
    const commits = commitsByHandle(readCommits('root', [task!], run)).get('t-1-fix') ?? []
    expect(commits[0]?.merges).toEqual([MERGE])
    const passOn = (head: string) => {
      return storedEvent('e', '2026-12-12T12:00:00Z', { type: 'gate-passed', gate: 'prepush', head })
    }
    expect(valuesOf(gatePassesOf(commits, [passOn(MERGE), passOn(CHILD)]), 'head')).toEqual([MERGE])
  })
})

describe(readCommits.name, () => {
  it('should read none where git fails, and throw what is no failure of git', () => {
    const items = tasksOf([storedEvent('e', WRITTEN_AT, { type: 'task-opened', task: 't-1-x', title: 'x' })])
    const failing = (error: Error): RunGit => {
      return () => {
        throw error
      }
    }
    expect(readCommits('.', items, failing(new ExecaSyncError()))).toEqual([])
    expect(() => {
      readCommits('.', items, failing(new TypeError('broken')))
    }).toThrow('broken')
  })
})
