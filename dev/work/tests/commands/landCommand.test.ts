import type { LandHow } from '../../src/commands/landCommand'
import type { RecordingContext } from '../../src/commands/recordingContext'
import type { RunGit } from '../../src/git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { landWork } from '../../src/commands/landCommand'
import { newEvent } from '../helpers/fixtures'
import { openWork } from '../../src/commands/openCommand'
import path from 'node:path'
import { readEvents } from '../../src/database/eventsTable'
import { runGit } from '../../src/git/runGit'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'
import { writeWorkingTree } from '../../src/git/workingTree'

const temp = useTempRepo()

const HANDLE = 'w-1-x'
const PULL_URL = 'https://github.com/o/r/pull/1'
const FULL_LANDING = [
  'rebase',
  'yarn prepush',
  'fast-forward dev',
  'yarn install',
  'push',
  'remove worktree',
  'delete branch',
] as const

/** What goes other than well in one landing. */
type Trouble = {
  /** Git refuses the step of this name. */
  readonly refuses?: string
  /** Done just before git takes the step. */
  readonly meanwhile?: { readonly step: string; readonly happens: () => void }
  /** In place of a gate that passes: gives its exit code. */
  readonly gate?: () => number
  readonly pull?: 'OPEN' | 'MERGED'
}

const git = (directory: string, ...args: string[]) => {
  return runGit(args, directory).trim()
}

const commitFile = (directory: string, file: string, text: string, ...lines: string[]) => {
  writeFileIn(directory, file, text)
  git(directory, 'add', '--all')
  git(directory, 'commit', '--quiet', '-m', [file, '', ...lines].join('\n'))
  return git(directory, 'rev-parse', 'HEAD')
}

const isForced = (args: readonly string[]) => {
  const isForcing = args.some((arg) => {
    return arg === '-f' || arg === '-D' || arg.startsWith('--force') || arg.startsWith('+')
  })
  return isForcing || args[0] === 'reset' || args[0] === 'stash'
}

/** A main checkout on dev with its origin, and the open work w-1-x whose one build is committed in its worktree. */
async function useLandableWork(spec?: string) {
  const root = fs.realpathSync.native(temp.path)
  const [origin, main] = [path.join(root, 'origin.git'), path.join(root, 'main')]
  fs.mkdirSync(main)
  git(root, 'init', '--quiet', '--bare', '-b', 'dev', origin)
  git(main, 'init', '--quiet', '-b', 'dev')
  for (const [key, value] of Object.entries({
    'user.name': 't',
    'user.email': 't@localhost',
    'commit.gpgsign': 'false',
    'core.autocrlf': 'false',
  })) {
    git(main, 'config', key, value)
  }
  writeFileIn(main, '.gitignore', '.work/\n.claude/\n')
  commitFile(main, 'a.txt', 'one\n')
  git(main, 'remote', 'add', 'origin', origin)
  git(main, 'push', '--quiet', 'origin', 'dev')

  const context = (by: RecordingContext['by'] = 'lead'): RecordingContext => {
    return { mainCheckout: main, events: readEvents(main), by }
  }
  const steps: string[] = []
  const gitCalls: (readonly string[])[] = []

  const passGate = (directory: string) => {
    const head = git(directory, 'rev-parse', 'HEAD')
    const pass = { gate: 'prepush', head, tree: writeWorkingTree(directory) }
    writeEvents(main, new Date().toISOString(), newEvent('gate-passed', pass))
  }

  const howWith = (trouble: Trouble): LandHow => {
    const run: RunGit = (args, cwd, env) => {
      gitCalls.push(args)
      const step = args[0] === 'push' && args.includes('--delete') ? 'delete origin branch' : stepOf(args)
      if (step) {
        steps.push(step)
      }
      if (step && step === trouble.meanwhile?.step) {
        trouble.meanwhile.happens()
      }
      if (step && step === trouble.refuses) {
        throw Object.assign(new Error('refused'), { stderr: `${step} is refused by the test`, exitCode: 1 })
      }
      return runGit(args, cwd, env)
    }
    return {
      run,
      runYarn: (args, cwd) => {
        steps.push(`yarn ${args[0]}`)
        if (args[0] !== 'prepush') {
          return Promise.resolve({ exitCode: 0, output: '' })
        }
        const exitCode = trouble.gate ? trouble.gate() : (passGate(cwd), 0)
        return Promise.resolve({ exitCode, output: 'the end of the gate' })
      },
      runGh: (args) => {
        if (args[1] === 'ready') {
          steps.push('mark ready')
          return ''
        }
        return JSON.stringify({ state: trouble.pull ?? 'OPEN', isDraft: true, url: PULL_URL })
      },
      removeLeftovers: () => {
        return Promise.resolve()
      },
      say: () => {},
    }
  }

  if (spec !== undefined) {
    writeFileIn(main, '.work/spec.md', spec)
  }
  const asked =
    spec === undefined ? { title: 'x', text: 'Do it.', model: 'opus' } : { spec: path.join(main, '.work/spec.md') }
  await openWork(context(), asked, howWith({}))
  steps.length = 0

  const worktree = path.join(main, '.claude', 'worktrees', HANDLE)
  commitFile(worktree, 'b.txt', 'work\n', `Work: ${HANDLE}`, 'Subtask: 1')

  return {
    main,
    worktree,
    origin,
    steps,
    gitCalls,
    passGate,
    context,
    land: (trouble: Trouble = {}, by?: RecordingContext['by']) => {
      steps.length = 0
      return landWork(context(by), HANDLE, howWith(trouble))
    },
    shaOf: (ref: string, directory = main) => {
      return git(directory, 'rev-parse', '--verify', ref)
    },
    landings: () => {
      return readEvents(main).filter((event) => {
        return event.type === 'work-landed'
      })
    },
    hasBranch: (directory = main) => {
      return git(directory, 'for-each-ref', `refs/heads/${HANDLE}`) !== ''
    },
  }
}

function stepOf([command, option]: readonly string[]) {
  if (command === 'rebase' || command === 'commit') {
    return command
  }
  if (command === 'merge') {
    return option === '--ff-only' ? 'fast-forward dev' : 'merge dev'
  }
  if (command === 'push') {
    return option === '--set-upstream' ? 'push branch' : 'push'
  }
  if (command === 'worktree' && option === 'remove') {
    return 'remove worktree'
  }
  return command === 'branch' && option === '-d' ? 'delete branch' : undefined
}

const REVIEWED_SPEC = [
  '# x',
  '',
  '## Subtasks',
  '',
  '### Subtask 1: Build (build, opus)',
  '',
  '### Subtask 2: The owner reads it (owner-review)',
  '',
].join('\n')

/** As above, of a work the owner reviews and said yes to, whose branch is on the origin. */
async function useReviewedWork() {
  const work = await useLandableWork(REVIEWED_SPEC)
  const question = { work: HANDLE, approval: 'review', question: 'Good?', options: ['yes'], pick: 'yes' }
  const at = new Date().toISOString()
  const [asked] = writeEvents(work.main, at, newEvent('awaiting-owner', question))
  // there is one: writeEvents gives each event it writes
  const yes = { event: asked!.id, how: 'answered', answer: 'yes' }
  writeEvents(work.main, at, newEvent('settled', yes))
  git(work.worktree, 'push', '--quiet', 'origin', HANDLE)
  return work
}

describe(landWork.name, { timeout: 90_000 }, () => {
  it('should rebase, pass the gate, fast-forward dev, push it, remove the worktree and the branch, and close, in that order', async () => {
    const work = await useLandableWork()
    commitFile(work.main, 'other.txt', 'dev\n')

    const closed = await work.land()

    expect(work.steps).toEqual(FULL_LANDING)
    expect(closed).toMatchObject({ handle: HANDLE, closed: { outcome: 'done' } })
    expect(work.shaOf('dev', work.origin)).toBe(work.shaOf('dev'))
    expect(work.landings()).toEqual([expect.objectContaining({ head: work.shaOf('dev') })])
    expect(fs.readFileSync(path.join(work.main, 'b.txt'), 'utf8')).toBe('work\n')
    expect([work.hasBranch(), fs.existsSync(work.worktree)]).toEqual([false, false])
  })

  it('should force nothing', async () => {
    const work = await useLandableWork()
    commitFile(work.main, 'other.txt', 'dev\n')

    await work.land()

    expect(work.steps).toEqual(FULL_LANDING)
    expect(work.gitCalls.filter(isForced)).toEqual([])
  })

  it('should do nothing that changes anything when it is refused', async () => {
    const work = await useLandableWork()
    const stateNow = () => {
      return [
        git(work.main, 'for-each-ref', 'refs/heads'),
        git(work.main, 'status', '--porcelain'),
        git(work.worktree, 'status', '--porcelain'),
        git(work.origin, 'for-each-ref'),
        readEvents(work.main).length,
      ]
    }
    const expectRefused = async (why: string, by?: RecordingContext['by']) => {
      const before = stateNow()
      await expect(work.land({}, by)).rejects.toThrow(why)
      expect(work.steps).toEqual([])
      expect(stateNow()).toEqual(before)
    }

    await expectRefused('run it from the main checkout', 'agent')
    writeFileIn(work.worktree, 'loose.txt', 'x')
    await expectRefused('is not clean')
    fs.rmSync(path.join(work.worktree, 'loose.txt'))
    git(work.main, 'switch', '--quiet', '-c', 'elsewhere')
    await expectRefused('the main checkout is on elsewhere, not on dev')
    git(work.main, 'switch', '--quiet', 'dev')
    commitFile(work.main, 'other.txt', 'on the origin only\n')
    git(work.main, 'push', '--quiet', 'origin', 'dev')
    git(work.main, 'reset', '--quiet', '--hard', 'HEAD~1')
    await expectRefused('the origin holds commits of dev that the local dev lacks')
  })

  it('should stop at a rebase in conflict and leave it as it stands', async () => {
    const work = await useLandableWork()
    commitFile(work.worktree, 'a.txt', 'of the work\n', `Work: ${HANDLE}`, 'Subtask: 1')
    const dev = commitFile(work.main, 'a.txt', 'of dev\n')
    const tip = work.shaOf(HANDLE)

    await expect(work.land()).rejects.toThrow(/a rebase is unfinished[\s\S]*In conflict:\n {2}a\.txt$/)

    const inConflict = () => {
      return git(work.worktree, 'diff', '--name-only', '--diff-filter=U')
    }
    expect([inConflict(), work.shaOf(HANDLE), work.shaOf('dev')]).toEqual(['a.txt', tip, dev])

    await expect(work.land()).rejects.toThrow(`Work: ${HANDLE}.rebase`)
    expect(work.steps).toEqual([])
    expect(inConflict()).toBe('a.txt')
  })

  it('should stop at a branch with merge commits that lacks a commit of dev, and rebase none that holds dev', async () => {
    const work = await useLandableWork()
    git(work.worktree, 'switch', '--quiet', '-c', 'side')
    commitFile(work.worktree, 'side.txt', 'side\n')
    git(work.worktree, 'switch', '--quiet', HANDLE)
    git(work.worktree, 'merge', '--quiet', '--no-ff', '--no-edit', 'side')
    commitFile(work.main, 'other.txt', 'dev\n')
    const tip = work.shaOf(HANDLE)

    await expect(work.land()).rejects.toThrow(`Work: ${HANDLE}.merge`)
    expect(work.steps).toEqual([])
    expect(work.shaOf(HANDLE)).toBe(tip)

    git(work.worktree, 'merge', '--quiet', '--no-edit', 'refs/heads/dev')
    const merged = work.shaOf(HANDLE)
    await work.land()
    expect(work.steps).not.toContain('rebase')
    expect(work.shaOf('dev', work.origin)).toBe(merged)
  })

  it('should stop at a gate that fails, and at a push that is refused, and record no landing', async () => {
    const work = await useLandableWork()
    const dev = work.shaOf('dev')

    const failing = () => {
      return 1
    }
    await expect(work.land({ gate: failing })).rejects.toThrow(/yarn prepush failed[\s\S]*the end of the gate/)
    expect(work.steps).toEqual(['yarn prepush'])
    expect(work.shaOf('dev')).toBe(dev)

    await expect(work.land({ refuses: 'push' })).rejects.toThrow('dev is not pushed: push is refused')
    expect(work.shaOf('dev', work.origin)).toBe(dev)
    expect(work.landings()).toEqual([])
    expect([work.hasBranch(), fs.existsSync(work.worktree)]).toEqual([true, true])
  })

  it('should push the commit the gate passed on, also when dev has got another since', async () => {
    const work = await useLandableWork()
    const gated = work.shaOf(HANDLE)
    const commitOnDev = () => {
      commitFile(work.main, 'late.txt', 'not gated\n')
    }

    await work.land({ meanwhile: { step: 'push', happens: commitOnDev } })

    expect(work.shaOf('dev', work.origin)).toBe(gated)
    expect(work.shaOf('dev')).not.toBe(gated)
  })

  it('should run no gate for a tip whose tree has a prepush pass', async () => {
    const work = await useLandableWork()
    work.passGate(work.worktree)

    await work.land()

    expect(work.steps).toEqual(
      FULL_LANDING.filter((step) => {
        return step !== 'rebase' && step !== 'yarn prepush'
      })
    )
  })

  it('should commit what the gate rewrote, and stop when the pass is not of the tip', async () => {
    const work = await useLandableWork()
    const dev = work.shaOf('dev')

    const passingNothing = () => {
      return 0
    }
    await expect(work.land({ gate: passingNothing })).rejects.toThrow(
      'yarn prepush passed, but not on what the tip of its branch holds'
    )
    expect(work.shaOf('dev')).toBe(dev)

    const rewriting = () => {
      writeFileIn(work.worktree, 'README.md', 'rewritten\n')
      work.passGate(work.worktree)
      return 0
    }
    await work.land({ gate: rewriting })
    expect(git(work.main, 'log', '-1', '--format=%B', 'dev')).toBe(
      `chore: what the gate rewrote\n\nWork: ${HANDLE}\nSubtask: none`
    )
    expect(git(work.origin, 'show', 'dev:README.md')).toBe('rewritten')
  })

  it('should go on where it stopped: after the gate, after the fast-forward, and after the push', async () => {
    const work = await useLandableWork()
    const tip = work.shaOf(HANDLE)

    await expect(work.land({ refuses: 'fast-forward dev' })).rejects.toThrow(
      'dev of the main checkout is not moved'
    )
    expect(work.steps).toEqual(['yarn prepush', 'fast-forward dev'])

    await expect(work.land({ refuses: 'push' })).rejects.toThrow('dev is not pushed')
    expect(work.steps).toEqual(['fast-forward dev', 'yarn install', 'push'])

    await expect(work.land({ refuses: 'remove worktree' })).rejects.toThrow('its worktree is not removed')
    expect(work.steps).toEqual(['fast-forward dev', 'yarn install', 'push', 'remove worktree'])

    await expect(work.land()).resolves.toMatchObject({ closed: { outcome: 'done' } })
    expect(work.steps).toEqual(['remove worktree', 'delete branch'])
    expect(work.shaOf('dev', work.origin)).toBe(tip)
    expect(work.landings()).toHaveLength(1)
  })

  it('should merge dev into a work the owner reviews, push it, mark its pull request ready, and stop', async () => {
    const work = await useReviewedWork()
    const dev = commitFile(work.main, 'other.txt', 'dev\n')
    git(work.main, 'push', '--quiet', 'origin', 'dev')

    await expect(work.land()).rejects.toThrow(`the owner merges it: ${PULL_URL}`)

    expect(work.steps).toEqual(['merge dev', 'yarn prepush', 'push branch', 'mark ready'])
    expect(work.shaOf(HANDLE, work.origin)).toBe(work.shaOf(HANDLE))
    expect(git(work.main, 'merge-base', 'dev', HANDLE)).toBe(dev)
    expect(work.shaOf('dev')).toBe(dev)
    expect(work.landings()).toEqual([])
    expect(fs.existsSync(work.worktree)).toBe(true)
    expect(work.gitCalls.filter(isForced)).toEqual([])
  })

  it('should bring dev to the origin once the owner merged, and refuse when the origin lacks a commit of the branch', async () => {
    const work = await useReviewedWork()
    const merged = work.shaOf(HANDLE)
    git(work.worktree, 'push', '--quiet', 'origin', `${HANDLE}:dev`)
    const dev = work.shaOf('dev')
    commitFile(work.worktree, 'late.txt', 'after the merge\n')

    await expect(work.land({ pull: 'MERGED' })).rejects.toThrow(
      'the dev of the origin lacks commits of its branch'
    )
    expect(work.steps).toEqual([])
    expect(work.shaOf('dev')).toBe(dev)

    git(work.worktree, 'reset', '--quiet', '--hard', merged)
    await expect(work.land({ pull: 'MERGED' })).resolves.toMatchObject({ closed: { outcome: 'done' } })

    expect(work.steps).toEqual([
      'fast-forward dev',
      'yarn install',
      'remove worktree',
      'delete branch',
      'delete origin branch',
    ])
    expect(work.shaOf('dev')).toBe(merged)
    expect([work.hasBranch(), work.hasBranch(work.origin), fs.existsSync(work.worktree)]).toEqual([
      false,
      false,
      false,
    ])
    expect(work.gitCalls.filter(isForced)).toEqual([])
  })
})
