import type { LiveAgent } from '../status/statusLive'
import type { RunGit } from '../git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { liveEntry } from '../status/statusLive'
import { liveEntryInMainCheckout } from '../status/statusLive'
import path from 'node:path'
import { readAllLive } from '../status/statusLive'
import { readLive } from '../status/statusLive'
import { useTempDir } from './helpers/useTempDir'
import { writeLive } from '../status/statusLive'

const NOW = new Date('2026-12-12T10:00:00.000Z')
const LATER = new Date('2026-12-12T10:05:00.000Z')

/** A git that answers from what a test says of the worktree. Every command it is asked is kept in `asked`. */
function gitOf(says: {
  head?: string
  numstat?: string
  status?: string
  nameStatus?: string
  count?: string
  fails?: string
}) {
  const asked: string[] = []
  const run: RunGit = (args) => {
    const command = args.slice(2).join(' ')
    asked.push(command)
    if (says.fails && command.includes(says.fails)) {
      throw new Error(`git failed: ${command}`)
    }
    if (command.startsWith('rev-parse')) {
      return `${says.head ?? 'head1'}\n`
    }
    if (command.startsWith('diff --numstat')) {
      return says.numstat ?? ''
    }
    if (command.startsWith('status')) {
      return says.status ?? ''
    }
    if (command.startsWith('diff --name-status')) {
      return says.nameStatus ?? ''
    }
    return `${says.count ?? '0'}\n`
  }
  return { run, asked }
}

describe(liveEntry.name, () => {
  const main = useTempDir()
  const folders = () => {
    return { main: main.path, worktree: path.join(main.path, '.claude/worktrees/agent-a1') }
  }

  it('should give the files that differ from where the agent began, committed or not, and its commits', () => {
    const { worktree } = folders()
    fs.mkdirSync(path.join(worktree, 'src'), { recursive: true })
    fs.writeFileSync(path.join(worktree, 'src/new.ts'), 'one\ntwo\n')
    const git = gitOf({
      numstat: '3\t1\tsrc/a.ts\0' + '0\t9\tgone.ts\0' + '5\t0\tadded.ts\0',
      nameStatus: 'M\0src/a.ts\0' + 'D\0gone.ts\0' + 'A\0added.ts\0',
      status: ' M src/a.ts\0' + '?? src/new.ts\0',
      count: '2',
    })
    const call = { before: false, tool: 'Edit', file: path.join(worktree, 'src/a.ts') }
    expect(liveEntry(folders(), undefined, call, { run: git.run, now: NOW })).toEqual({
      at: NOW.toISOString(),
      worktree: '.claude/worktrees/agent-a1',
      start: 'head1',
      did: { what: 'edited src/a.ts', at: NOW.toISOString() },
      commits: 2,
      files: [
        { path: 'added.ts', state: 'added', plus: 5, minus: 0, committed: true, at: NOW.toISOString() },
        { path: 'gone.ts', state: 'deleted', plus: 0, minus: 9, committed: true, at: NOW.toISOString() },
        { path: 'src/a.ts', state: 'changed', plus: 3, minus: 1, committed: false, at: NOW.toISOString() },
        { path: 'src/new.ts', state: 'added', plus: 2, minus: 0, committed: false, at: NOW.toISOString() },
      ],
    })
  })

  it('should keep the time a file was last seen to change, unless the tool call touched it', () => {
    const git = gitOf({ numstat: '3\t1\ta.ts\0' + '1\t1\tb.ts\0', nameStatus: 'M\0a.ts\0' + 'M\0b.ts\0' })
    const first = liveEntry(folders(), undefined, { before: false, tool: 'Bash' }, { run: git.run, now: NOW })
    const call = { before: false, tool: 'Edit', file: 'b.ts' }
    const second = liveEntry(folders(), first, call, { run: git.run, now: LATER })
    expect(
      second.files.map((file) => {
        return [file.path, file.at]
      })
    ).toEqual([
      ['a.ts', NOW.toISOString()],
      ['b.ts', LATER.toISOString()],
    ])
    expect(second.start).toBe('head1')
  })

  it('should say what the agent is doing before a tool runs, and keep what it did last', () => {
    const git = gitOf({})
    const did = liveEntry(
      folders(),
      undefined,
      { before: false, tool: 'Bash', description: 'Ran the gate' },
      { run: git.run, now: NOW }
    )
    const doing = liveEntry(folders(), did, { before: true, tool: 'Bash' }, { run: git.run, now: LATER })
    expect(doing.doing).toEqual({ what: 'a Bash call', since: LATER.toISOString() })
    expect(doing.did).toEqual({ what: 'Ran the gate', at: NOW.toISOString() })
  })

  it('should begin again at the head when the commit it began at is gone, and count no commits it cannot', () => {
    const before = {
      at: NOW.toISOString(),
      worktree: 'w',
      start: 'gone1',
      commits: 3,
      files: [],
    } satisfies LiveAgent
    const git = gitOf({ head: 'head2', fails: 'gone1' })
    const entry = liveEntry(folders(), before, { before: false, tool: 'Bash' }, { run: git.run, now: LATER })
    expect(entry.start).toBe('head2')
    const failing = gitOf({ fails: 'rev-list' })
    expect(
      liveEntry(folders(), undefined, { before: false, tool: 'Bash' }, { run: failing.run, now: NOW }).commits
    ).toBe(0)
  })

  it('should fail when git cannot say what differs for an agent seen for the first time', () => {
    const git = gitOf({ fails: 'diff --numstat' })
    expect(() => {
      return liveEntry(folders(), undefined, { before: false, tool: 'Bash' }, { run: git.run, now: NOW })
    }).toThrow(/git failed/)
  })

  it('should count no lines of a new file that is not text or is not there', () => {
    const { worktree } = folders()
    fs.mkdirSync(worktree, { recursive: true })
    fs.writeFileSync(path.join(worktree, 'data.bin'), Buffer.from([1, 0, 2]))
    fs.writeFileSync(path.join(worktree, 'empty.txt'), '')
    fs.writeFileSync(path.join(worktree, 'one.txt'), 'no newline')
    const git = gitOf({ status: '?? data.bin\0' + '?? empty.txt\0' + '?? gone.txt\0' + '?? one.txt\0' })
    const entry = liveEntry(folders(), undefined, { before: false, tool: 'Bash' }, { run: git.run, now: NOW })
    expect(
      entry.files.map((file) => {
        return [file.path, file.plus]
      })
    ).toEqual([
      ['data.bin', 0],
      ['empty.txt', 0],
      ['gone.txt', 0],
      ['one.txt', 1],
    ])
  })
})

describe(liveEntryInMainCheckout.name, () => {
  it('should say what the agent did, with no files and no worktree', () => {
    const call = { before: false, tool: 'Write', file: 'a.ts' }
    expect(liveEntryInMainCheckout(undefined, call, NOW)).toEqual({
      at: NOW.toISOString(),
      worktree: '',
      start: '',
      did: { what: 'a Write call', at: NOW.toISOString() },
      commits: 0,
      files: [],
    })
  })
})

describe(writeLive.name, () => {
  const main = useTempDir()
  const entry = (at: Date): LiveAgent => {
    return liveEntryInMainCheckout(undefined, { before: false, tool: 'Bash' }, at)
  }

  it("should write the agent's entry, and give every entry there is by agent", () => {
    expect(readAllLive(main.path)).toEqual({})
    expect(readLive(main.path, 'a1')).toBeUndefined()
    writeLive(main.path, 'a1', entry(NOW), NOW.getTime())
    writeLive(main.path, 'a/2', entry(LATER), LATER.getTime())
    expect(readLive(main.path, 'a1')).toEqual(entry(NOW))
    expect(readAllLive(main.path)).toEqual({ 'a/2': entry(LATER), 'a1': entry(NOW) })
    expect(readLive(main.path, 'nobody')).toBeUndefined()
  })

  it('should keep an entry newer than the one given: the hook before a short command may end last', () => {
    writeLive(main.path, 'a1', entry(LATER), LATER.getTime())
    writeLive(main.path, 'a1', entry(NOW), LATER.getTime())
    expect(readLive(main.path, 'a1')?.at).toBe(LATER.toISOString())
  })

  it('should drop an entry not written for a week', () => {
    writeLive(main.path, 'old', entry(NOW), NOW.getTime())
    const eightDaysOn = NOW.getTime() + 8 * 24 * 60 * 60 * 1000
    writeLive(main.path, 'new', entry(new Date(eightDaysOn)), eightDaysOn)
    expect(Object.keys(readAllLive(main.path))).toEqual(['new'])
  })
})
