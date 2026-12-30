import type { WriterStanding } from '../../src/hooks/writeGuard'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isInWorktreeOfNoWork } from '../../src/hooks/writeGuard'
import { it } from 'vitest'
import path from 'node:path'
import { standingOfWriter } from '../../src/hooks/writeGuard'
import { storedEvent } from '../helpers/fixtures'
import { useTempRepo } from '../helpers/tempRepo'
import { worksOf } from '../../src/works/works'
import { writeRefusal } from '../../src/hooks/writeGuard'
import { WRITTEN_AT } from '../helpers/fixtures'

const ONE = 'w-1-one'
const TWO = 'w-2-two'

const eventOf = (id: string, body: object): WrittenEvent => {
  return storedEvent(`${id}-aaaaaaaa`, WRITTEN_AT, body)
}
const opened = [
  eventOf('1', { type: 'work-opened', work: ONE, title: 'one' }),
  eventOf('2', { type: 'work-opened', work: TWO, title: 'two' }),
]
// there are two: opened holds both
const [one, two] = worksOf(opened) as [ReturnType<typeof worksOf>[number], ReturnType<typeof worksOf>[number]]

const temp = useTempRepo()

// A main checkout with the worktree and the paper directory of two works, and
// a directory outside it
let root = ''
let main = ''
let outside = ''
const inMain = (...parts: string[]) => {
  return path.join(main, ...parts)
}
const worktreeOf = (handle: string) => {
  return inMain('.claude', 'worktrees', handle)
}
const papersOf = (handle: string) => {
  return inMain('.work', `2026-12-01-${handle}`)
}

beforeEach(() => {
  root = fs.realpathSync.native(temp.path)
  main = path.join(root, 'main')
  outside = path.join(root, 'outside')
  for (const directory of [inMain('src'), outside]) {
    fs.mkdirSync(directory, { recursive: true })
  }
  for (const handle of [ONE, TWO]) {
    fs.mkdirSync(worktreeOf(handle), { recursive: true })
    fs.mkdirSync(papersOf(handle), { recursive: true })
  }
})

const isRefused = (file: string, standing: WriterStanding) => {
  return writeRefusal(file, standing, main) !== undefined
}
const ofOne: WriterStanding = { kind: 'work', work: one }
const lookup: WriterStanding = { kind: 'lookup' }
const closed: WriterStanding = { kind: 'closed-work', handle: ONE }
const unknown: WriterStanding = { kind: 'unknown', openWorks: [one, two] }

describe(standingOfWriter.name, () => {
  it('should tell an agent not yet joined by the call that dispatched it, and one of no known call by neither', () => {
    const events = [
      ...opened,
      eventOf('3', { type: 'agent-dispatched', what: 'x', work: ONE, call: 'c1' }),
      eventOf('4', { type: 'agent-dispatched', what: 'y', call: 'c2' }),
    ]
    const standingBy = (call: string | undefined) => {
      return standingOfWriter(events, { agent: 'a1', call })
    }

    expect(standingBy('c1')).toMatchObject({ kind: 'work', work: { handle: ONE } })
    expect(standingBy('c2')).toEqual({ kind: 'lookup' })
    for (const call of [undefined, 'c9']) {
      expect(standingBy(call)).toMatchObject({ kind: 'unknown', openWorks: [{ handle: ONE }, { handle: TWO }] })
    }
  })
})

describe(writeRefusal.name, () => {
  it('should let an agent of a work write in its worktree and the directory of its work, and name them else', () => {
    expect(isRefused(path.join(worktreeOf(ONE), 'new', 'a.ts'), ofOne)).toBe(false)
    expect(isRefused(path.join(papersOf(ONE), 'plan.md'), ofOne)).toBe(false)
    for (const file of [
      inMain('src', 'a.ts'),
      path.join(worktreeOf(TWO), 'a.ts'),
      path.join(papersOf(TWO), 'a'),
    ]) {
      const refusal = writeRefusal(file, ofOne, main)
      expect(refusal, file).toContain(`Write in ${worktreeOf(ONE)}; its papers go in ${papersOf(ONE)}`)
    }
  })

  it('should refuse a lookup and an agent of a closed work any write inside the main checkout', () => {
    for (const standing of [lookup, closed]) {
      for (const file of [inMain('a.ts'), path.join(worktreeOf(ONE), 'a.ts'), path.join(papersOf(ONE), 'a')]) {
        expect(isRefused(file, standing), `${standing.kind} ${file}`).toBe(true)
      }
    }
  })

  it('should let an agent of no known call write in the worktree and the directory of any open work', () => {
    for (const handle of [ONE, TWO]) {
      expect(isRefused(path.join(worktreeOf(handle), 'a.ts'), unknown)).toBe(false)
      expect(isRefused(path.join(papersOf(handle), 'a.md'), unknown)).toBe(false)
    }
    expect(isRefused(inMain('src', 'a.ts'), unknown)).toBe(true)
  })

  it('should let every agent write outside the repository, and an agent of a task anywhere', () => {
    for (const standing of [ofOne, lookup, closed, unknown]) {
      expect(isRefused(path.join(outside, 'a.ts'), standing), standing.kind).toBe(false)
    }
    expect(isRefused(inMain('src', 'a.ts'), { kind: 'task' })).toBe(false)
  })

  it('should judge a path by what it leads to, through "..", another case, a junction and a link to nothing', () => {
    const inWorktree = (...parts: string[]) => {
      return [worktreeOf(ONE), ...parts].join(path.sep)
    }
    fs.symlinkSync(inMain('src'), inWorktree('to-main'), 'junction')
    fs.symlinkSync(inMain('not-there'), inWorktree('to-nothing'), 'junction')
    fs.symlinkSync(worktreeOf(ONE), path.join(outside, 'to-worktree'), 'junction')
    fs.symlinkSync(inMain('src'), path.join(outside, 'to-main'), 'junction')

    expect(isRefused(inWorktree('..', '..', '..', 'src', 'a.ts'), ofOne)).toBe(true)
    expect(isRefused(inWorktree('to-main', 'a.ts'), ofOne)).toBe(true)
    expect(isRefused(inWorktree('to-nothing', 'a.ts'), ofOne)).toBe(true)
    expect(isRefused(path.join(outside, 'to-main', 'a.ts'), ofOne)).toBe(true)
    expect(isRefused(path.join(outside, 'to-worktree', 'a.ts'), ofOne)).toBe(false)
    // Another spelling of a path is the same file only where the case is ignored
    if (process.platform === 'win32') {
      expect(isRefused(inMain('src', 'a.ts').toUpperCase(), ofOne)).toBe(true)
      expect(isRefused(inWorktree('a.ts').toUpperCase(), ofOne)).toBe(false)
    }
  })
})

describe(isInWorktreeOfNoWork.name, () => {
  it('should hold in a worktree of no work, and not in the main checkout, a worktree of a work or one that is gone', () => {
    const ofAgent = worktreeOf('agent-abc')
    fs.mkdirSync(ofAgent)
    const worktrees = [
      { path: main, branch: 'dev' },
      { path: ofAgent, branch: 'worktree-agent-abc' },
      { path: worktreeOf(ONE), branch: ONE },
      { path: worktreeOf('gone'), branch: 'gone' },
    ]
    const isHeld = (directory: string) => {
      return isInWorktreeOfNoWork(path.join(directory, 'a.ts'), worktrees, main)
    }

    expect(isHeld(ofAgent)).toBe(true)
    for (const directory of [inMain('src'), worktreeOf(ONE), worktreeOf('gone'), outside]) {
      expect(isHeld(directory), directory).toBe(false)
    }
  })
})
