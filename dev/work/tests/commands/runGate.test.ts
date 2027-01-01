import type { GateHow } from '../../src/commands/runGate'
import type { RunGit } from '../../src/git/runGit'
import type { ScriptEnd } from '../../src/gates/watchScript'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { PROCESS_TEST_MS } from '../helpers/limits'
import { SYSTEM_WAIT_MS } from '../helpers/limits'
import { readGateRuns } from '../../src/database/gateRunsTable'
import { isProcessAlive } from '../../src/gates/processAlive'
import { runGate } from '../../src/commands/runGate'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { stepMarkText } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from '../helpers/tempRepo'

const NOW = Date.parse('2026-12-20T12:00:00Z')
const FLAGS = ['--debug'] as const

const repo = useTempRepo()

afterEach(() => {
  vi.useRealTimers()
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
    treeOf: () => {
      return ''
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

/** A script that prints these lines and ends so. */
const printing = (lines: readonly string[], end: ScriptEnd = { exitCode: 1 }): Partial<GateHow> => {
  return {
    start: (_script, _flags, _cwd, { onLine }) => {
      lines.forEach(onLine)
      return { ended: Promise.resolve(end), stop: vi.fn(), letGo: vi.fn() }
    },
  }
}

/** Where the log of a run started at `startedMs` is. */
function logFile(gate: string, startedMs = NOW): string {
  return path.join(repo.path, '.work', 'gates', `${startedMs}-${gate}.log`)
}

/** A time of a run of its own, as the name of a log is made of it. */
const startingAt = (startedMs: number): Partial<GateHow> => {
  return {
    now: () => {
      return startedMs
    },
  }
}

/** A step that may run for a second, started, in a script whose stop does what `stop` does, and which never ends. */
function stepThatHangs(stop: () => void) {
  const script = pendingScript()
  script.stop.mockImplementation(stop)
  const gate = howWith({
    start: (_script, _flags, _cwd, { onLine }) => {
      onLine(stepMarkText({ step: 'slow', state: 'started', limitMs: 1000 }))
      return script
    },
  })
  return { ...gate, script }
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

    it('should record the tree there is when a run passes or fails, and none when it is stopped', async () => {
      const treeOf = vi.fn(() => {
        return 'abc123'
      })
      for (const exitCode of [0, 1]) {
        await runGate('precommit', FLAGS, howWith({ treeOf, ...endingWith({ exitCode }) }).how)
        expect(readGateRuns(repo.path).at(-1)).toMatchObject({ exitCode, tree: 'abc123' })
      }
      treeOf.mockClear()
      await runGate('precommit', FLAGS, howWith({ treeOf, ...endingWith({ signal: 'SIGKILL' }) }).how)
      expect(readGateRuns(repo.path).at(-1)).not.toHaveProperty('tree')
      expect(treeOf).not.toHaveBeenCalled()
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
    it('should write everything the script prints to .work/gates/<start in ms>-<gate>.log of the main checkout', async () => {
      const checkout = path.join(repo.path, '.claude', 'worktrees', 'w-1')
      const lines = [
        'before any step',
        stepMarkText({ step: 'a', state: 'started', limitMs: 1000 }),
        'inside a step',
        stepMarkText({ step: 'a', state: 'failed', seconds: 1 }),
      ]
      const { how } = howWith({ run: gitIn(checkout, 'w-1', repo.path), ...printing(lines) })
      await runGate('precommit', [], how)
      const log = fs.readFileSync(logFile('precommit'), 'utf8')
      expect(log.split('\n')).toEqual(
        expect.arrayContaining(['before any step', 'inside a step', 'a [FAIL] 1.0 s', 'gate failed: precommit'])
      )
      expect(fs.existsSync(path.join(checkout, '.work'))).toBe(false)
    })

    it('should write it plain, without color codes', async () => {
      const { how } = howWith(printing(['\u001B[31mred\u001B[39m']))
      await runGate('precommit', [], how)
      const log = fs.readFileSync(logFile('precommit'), 'utf8')
      expect(log).toMatch(/^red\n/)
      expect(log).not.toContain('\u001B')
    })

    it('should delete the log of a run that passed', async () => {
      const script = pendingScript()
      const { how } = howWith({
        start: () => {
          return script
        },
      })
      const done = runGate('precommit', FLAGS, how)
      expect(fs.existsSync(logFile('precommit'))).toBe(true)
      script.end({ exitCode: 0 })
      await done
      expect(fs.existsSync(logFile('precommit'))).toBe(false)
    })

    it('should delete the log of a run that a signal stopped', async () => {
      const script = pendingScript()
      const gate = howWith({
        start: () => {
          return script
        },
      })
      const done = runGate('precommit', FLAGS, gate.how)
      expect(fs.existsSync(logFile('precommit'))).toBe(true)
      gate.signal('SIGINT')
      expect(fs.existsSync(logFile('precommit'))).toBe(false)
      script.end({ signal: 'SIGKILL' })
      await done
    })

    it('should keep the log of a run that failed, until the next run in the same checkout starts', async () => {
      const worktree = path.join(repo.path, '.claude', 'worktrees', 'w-1')
      fs.mkdirSync(worktree, { recursive: true })
      await runGate('precommit', FLAGS, howWith(endingWith({ exitCode: 1 })).how)
      const elsewhere = { run: gitIn(worktree, 'w-1', repo.path), ...startingAt(NOW + 1) }
      await runGate('precommit', FLAGS, howWith(elsewhere).how)
      expect(fs.existsSync(logFile('precommit'))).toBe(true)
      await runGate('prepush', FLAGS, howWith(startingAt(NOW + 2)).how)
      expect(fs.existsSync(logFile('precommit'))).toBe(false)
    })

    it('should delete the log of a run that died at the next start of any gate', async () => {
      const deadPid = 11
      const worktree = path.join(repo.path, '.claude', 'worktrees', 'w-1')
      const startedAt = new Date(NOW - 1000).toISOString()
      saveGateStartAndPrune(repo.path, { gate: 'precommit', checkout: worktree, pid: deadPid, startedAt }, () => {
        return true
      })
      writeFileIn(repo.path, `.work/gates/${NOW - 1000}-precommit.log`, 'half a run\n')
      const { how } = howWith({
        isAlive: (pid) => {
          return pid !== deadPid
        },
      })
      await runGate('prepush', FLAGS, how)
      expect(fs.existsSync(logFile('precommit', NOW - 1000))).toBe(false)
    })

    it('should still run a gate whose log cannot be written', async () => {
      writeFileIn(repo.path, '.work/gates', 'a file where the directory of the logs belongs')
      const { how } = howWith(printing(['said'], { exitCode: 5 }))
      expect(await runGate('precommit', [], how)).toBe(5)
      expect(how.warn).toHaveBeenCalledWith(expect.stringContaining('has no log'))
      expect(how.warn).not.toHaveBeenCalledWith(expect.stringContaining('not recorded'))
      expect(readGateRuns(repo.path)).toMatchObject([{ exitCode: 5 }])
    })
  })

  describe('the step limit', () => {
    // With the real start: the gate is run in a temp repository whose script is made up here
    it(
      'should stop a step past its limit with its children, and fail the gate with the line that says so',
      { timeout: PROCESS_TEST_MS },
      async () => {
        initGitRepo(repo.path)
        const node = process.execPath.replaceAll('\\', '/')
        const stays = "require('fs').writeFileSync('child.pid', String(process.pid)); setTimeout(() => {}, 600000)"
        writeFileIn(repo.path, 'mark', `${stepMarkText({ step: 'slow', state: 'started', limitMs: 500 })}\n`)
        // The step starts once the child is there, so the limit cannot pass before it
        const script = [
          `"${node}" -e "${stays}" &`,
          'until [ -s child.pid ]; do sleep 0.05; done',
          'cat mark',
          'wait',
        ]
        writeFileIn(repo.path, 'scripts/precommit.sh', `${script.join('\n')}\n`)
        vi.spyOn(process, 'cwd').mockReturnValue(repo.path)
        const printed: string[] = []
        vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
          printed.push(String(chunk))
          return true
        })
        const pidFile = path.join(repo.path, 'child.pid')
        try {
          expect(await runGate('precommit', [])).toBe(1)
          expect(printed.join('')).toContain('step slow ran longer than 0.5 seconds\n')
          // Killed with the script, not let go
          expect(printed.join('')).not.toContain('may still be alive')
          const pid = Number(fs.readFileSync(pidFile, 'utf8'))
          await vi.waitFor(
            () => {
              expect(isProcessAlive(pid)).toBe(false)
            },
            { timeout: SYSTEM_WAIT_MS }
          )
        } finally {
          const pid = fs.existsSync(pidFile) ? Number(fs.readFileSync(pidFile, 'utf8')) : undefined
          if (pid && isProcessAlive(pid)) {
            process.kill(pid)
          }
        }
      }
    )

    it.each([
      [
        'fails',
        () => {
          throw new Error('access denied')
        },
      ],
      ['does nothing', () => {}],
    ])(
      'should end, and say that something may still be alive, when stopping the script %s',
      async (_how, stop) => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const gate = stepThatHangs(stop)
        const done = runGate('precommit', [], gate.how)
        await vi.runAllTimersAsync()
        expect(await done).toBe(1)
        expect(gate.script.letGo).toHaveBeenCalledOnce()
        const log = fs.readFileSync(logFile('precommit'), 'utf8')
        expect(log).toContain('step slow ran longer than 1 second\n')
        expect(log).toContain('may still be alive')
      }
    )

    it('should stop what holds the output open after the script exited, and keep its exit code', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const script = pendingScript()
      script.stop.mockImplementation(() => {
        script.end({ exitCode: 3 })
      })
      const { how } = howWith({
        start: (_script, _flags, _cwd, { onExit }) => {
          queueMicrotask(() => {
            onExit({ exitCode: 3 })
          })
          return script
        },
      })
      const done = runGate('precommit', FLAGS, how)
      await vi.runAllTimersAsync()
      expect(await done).toBe(3)
      expect(script.stop).toHaveBeenCalledOnce()
      expect(script.letGo).not.toHaveBeenCalled()
    })
  })
})
