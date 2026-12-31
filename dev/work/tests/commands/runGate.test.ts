import type { GateHow } from '../../src/commands/runGate'
import type { RunGit } from '../../src/git/runGit'
import type { ScriptEnd } from '../../src/gates/watchScript'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { readGateRuns } from '../../src/database/gateRunsTable'
import { runGate } from '../../src/commands/runGate'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'

const NOW = Date.parse('2026-12-20T12:00:00Z')
const FLAGS = ['--debug']

const repo = useTempRepo()

afterEach(() => {
  vi.restoreAllMocks()
})

/** A git that says where it is: the checkout, its branch (none: a detached HEAD) and the main checkout it belongs to. */
function gitIn(checkout: string, branch: string | undefined, mainCheckout: string): RunGit {
  return (args) => {
    if (args.includes('--show-toplevel')) {
      return `${checkout}\n`
    }
    if (args[0] === 'branch') {
      return `${branch ?? ''}\n`
    }
    return `${path.join(mainCheckout, '.git')}\n`
  }
}

/** A script that has not ended yet, and how to end it. */
function pendingScript() {
  const { promise, resolve } = Promise.withResolvers<ScriptEnd>()
  return { ended: promise, stop: vi.fn(), letGo: vi.fn(), end: resolve }
}

/** How `runGate` runs in a test: git says the main checkout is the temp repo, a script is started by nothing but this. */
function howWith(overrides: Partial<GateHow> = {}) {
  const stopListening = vi.fn()
  const listeners: ((signal: NodeJS.Signals) => void)[] = []
  const how: GateHow = {
    run: gitIn(repo.path, 'dev', repo.path),
    start: vi.fn(() => {
      return { ended: Promise.resolve<ScriptEnd>({ exitCode: 0 }), stop: vi.fn(), letGo: vi.fn() }
    }),
    isAlive: () => {
      return true
    },
    listen: vi.fn((onSignal) => {
      listeners.push(onSignal)
      return stopListening
    }),
    now: () => {
      return NOW
    },
    warn: vi.fn(),
    screen: { isTerminal: false, write: vi.fn() },
    ...overrides,
  }
  return {
    how,
    stopListening,
    signal: (signal: NodeJS.Signals) => {
      return listeners.forEach((listener) => {
        return listener(signal)
      })
    },
  }
}

const endingWith = (end: ScriptEnd): Partial<GateHow> => {
  return {
    start: vi.fn(() => {
      return { ended: Promise.resolve(end), stop: vi.fn(), letGo: vi.fn() }
    }),
  }
}

describe(runGate.name, () => {
  describe('what it starts', () => {
    it('should start scripts/<gate>.sh of the root of the checkout, in that root, with the flags as given', async () => {
      const checkout = path.join(repo.path, '.claude', 'worktrees', 'w-1')
      const { how } = howWith({ run: gitIn(checkout, 'w-1', repo.path) })
      await runGate('prepush', FLAGS, how)
      expect(how.start).toHaveBeenCalledExactlyOnceWith(
        path.join(checkout, 'scripts', 'prepush.sh'),
        FLAGS,
        checkout,
        expect.anything()
      )
    })

    it('should start nothing for a word that is no gate, print the usage line and give exit code 2', async () => {
      const { how } = howWith()
      expect(await runGate('precommmit', FLAGS, how)).toBe(2)
      expect(how.start).not.toHaveBeenCalled()
      expect(how.warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('usage: yarn work gate'))
    })
  })

  describe('what it records', () => {
    it('should record the start in the database of the main checkout: the gate, the branch, the checkout, its pid and the time', async () => {
      const script = pendingScript()
      const { how } = howWith({
        start: () => {
          return script
        },
      })
      const done = runGate('prepush', FLAGS, how)
      expect(readGateRuns(repo.path)).toEqual([
        {
          seq: 1,
          gate: 'prepush',
          branch: 'dev',
          checkout: repo.path,
          pid: process.pid,
          startedAt: new Date(NOW).toISOString(),
        },
      ])
      script.end({ exitCode: 0 })
      await done
    })

    it('should record the start from a worktree in the database of the main checkout', async () => {
      const checkout = path.join(repo.path, '.claude', 'worktrees', 'w-1')
      const { how } = howWith({ run: gitIn(checkout, 'w-1', repo.path) })
      await runGate('precommit', FLAGS, how)
      expect(readGateRuns(repo.path)).toMatchObject([{ checkout, branch: 'w-1' }])
      expect(fs.existsSync(path.join(checkout, '.work'))).toBe(false)
    })

    it('should record no branch on a detached HEAD', async () => {
      const { how } = howWith({ run: gitIn(repo.path, undefined, repo.path) })
      await runGate('precommit', FLAGS, how)
      expect(readGateRuns(repo.path)[0]).not.toHaveProperty('branch')
    })

    it('should record the end with the exit code of the script', async () => {
      const { how } = howWith(endingWith({ exitCode: 3 }))
      await runGate('precommit', FLAGS, how)
      expect(readGateRuns(repo.path)).toMatchObject([{ endedAt: new Date(NOW).toISOString(), exitCode: 3 }])
    })

    it('should record the end with no exit code when a signal ended the script', async () => {
      const { how } = howWith(endingWith({ signal: 'SIGKILL' }))
      await runGate('precommit', FLAGS, how)
      const [run] = readGateRuns(repo.path)
      expect(run).toHaveProperty('endedAt')
      expect(run).not.toHaveProperty('exitCode')
    })

    it('should record the end with no exit code at SIGINT, SIGTERM or SIGHUP, and not again when the script ends', async () => {
      for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
        const script = pendingScript()
        const gate = howWith({
          start: () => {
            return script
          },
        })
        const done = runGate('precommit', FLAGS, gate.how)
        gate.signal(signal)
        const [stopped] = readGateRuns(repo.path).slice(-1)
        script.end({ exitCode: 1 })
        await done
        expect(stopped, signal).toHaveProperty('endedAt')
        expect(readGateRuns(repo.path).slice(-1)).toEqual([stopped])
        expect(stopped, signal).not.toHaveProperty('exitCode')
      }
    })

    it('should stop the script at SIGINT, SIGTERM and SIGHUP, and give 128 and the number of the first', async () => {
      const script = pendingScript()
      const gate = howWith({
        start: () => {
          return script
        },
      })
      const done = runGate('precommit', FLAGS, gate.how)
      gate.signal('SIGINT')
      gate.signal('SIGTERM')
      gate.signal('SIGHUP')
      expect(script.stop).toHaveBeenCalledTimes(3)
      script.end({ signal: 'SIGKILL' })
      expect(await done).toBe(130)
      expect(gate.stopListening).toHaveBeenCalledOnce()
    })

    it('should record the end with exit code 1 when the script cannot start, and throw its error', async () => {
      const cannotStart = new Error('spawn failed')
      const { how } = howWith({
        start: () => {
          throw cannotStart
        },
      })
      await expect(runGate('precommit', FLAGS, how)).rejects.toThrow('spawn failed')
      expect(readGateRuns(repo.path)).toMatchObject([{ exitCode: 1 }])
    })
  })

  describe('the exit code', () => {
    it('should give the exit code of the script', async () => {
      const failing = howWith(endingWith({ exitCode: 3 }))
      const passing = howWith(endingWith({ exitCode: 0 }))
      expect(await runGate('precommit', FLAGS, failing.how)).toBe(3)
      expect(await runGate('precommit', FLAGS, passing.how)).toBe(0)
    })

    it('should give 128 and the number of the signal that ended the script: 130 for SIGINT', async () => {
      const { how } = howWith(endingWith({ signal: 'SIGINT' }))
      expect(await runGate('precommit', FLAGS, how)).toBe(130)
    })
  })

  describe('a run that cannot be recorded', () => {
    it('should run the script in the working directory and record nothing when git cannot say the checkout', async () => {
      const cwd = repo.path
      vi.spyOn(process, 'cwd').mockReturnValue(cwd)
      const { how } = howWith({
        run: () => {
          throw new Error('not a git repository')
        },
        ...endingWith({ exitCode: 4 }),
      })
      expect(await runGate('precommit', FLAGS, how)).toBe(4)
      const script = path.join(cwd, 'scripts', 'precommit.sh')
      expect(how.start).toHaveBeenCalledExactlyOnceWith(script, FLAGS, cwd, expect.anything())
      expect(fs.readdirSync(cwd)).toEqual([])
    })

    it('should still run the script and give its exit code when the database cannot be written, and say so on stderr', async () => {
      fs.writeFileSync(path.join(repo.path, '.work'), 'a file where the directory of the database belongs')
      const { how } = howWith(endingWith({ exitCode: 5 }))
      expect(await runGate('precommit', FLAGS, how)).toBe(5)
      expect(how.start).toHaveBeenCalledOnce()
      expect(how.warn).toHaveBeenCalledWith(expect.stringContaining('not recorded'))
    })
  })

  describe('the log', () => {
    it.todo(
      'should write everything the script prints to .work/gates/<start in ms>-<gate>.log of the main checkout'
    )
    it.todo('should write it plain, without color codes')
    it.todo('should delete the log of a run that passed')
    it.todo('should delete the log of a run that a signal stopped')
    it.todo('should keep the log of a run that failed, until the next run in the same checkout starts')
    it.todo('should delete the log of a run that died at the next start of any gate')
    it.todo('should still run a gate whose log cannot be written')
  })

  describe('the step limit', () => {
    it.todo('should stop a step past its limit with its children, and fail the gate with the line that says so')
    it.todo(
      'should end, and say that something may still be alive, when stopping the script fails or does nothing'
    )
    it.todo('should stop what holds the output open after the script exited, and keep its exit code')
  })
})
