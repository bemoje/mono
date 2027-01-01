import { onTestFinished } from 'vitest'
import cp from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { startWindowsJobHelper } from '../../src/internal/startWindowsJobHelper'
import { WINDOWS_JOB_HELPER_SCRIPT } from '../../src/internal/WINDOWS_JOB_HELPER_SCRIPT'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const isWindows = process.platform === 'win32'
/** The most that an event is waited for: only for one that never comes, as a busy machine starts PowerShell in seconds. */
const EVENT_LIMIT_MS = 30_000
/** PowerShell that writes a file as the helper does: whole and closed once it is there, else removing it fails. */
const writeWhole = (file: string, value: string) => {
  return `Set-Content -LiteralPath "${file}.part" -Value "${value}"; Move-Item -LiteralPath "${file}.part" -Destination "${file}" -Force`
}
const WRITE_READY = writeWhole('$env:BEMOJE_RUN_JOB_HELPER_STATUS', 'ready')
/** A script that says `ready`, then writes to `file` each time all lines it was sent so far, joined by a space. */
const writesLines = (ready: string, file: string) => {
  return `${writeWhole('$env:BEMOJE_RUN_JOB_HELPER_STATUS', ready)}\n$sent = @()\nwhile ($null -ne ($line = [Console]::In.ReadLine())) { $sent += $line; ${writeWhole(file, '$sent')} }`
}
const started: cp.ChildProcess[] = []
const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const waitUntil = async (isDone: () => boolean) => {
  for (const until = Date.now() + EVENT_LIMIT_MS; !isDone() && Date.now() < until;) {
    await new Promise((resolve) => {
      return setTimeout(resolve, 100)
    })
  }
  return isDone()
}
/** A node child that starts a node grandchild, detached: out of node's job, and of its parent's tree once it exits. */
const startChildWithGrandchild = (grandchildIn: 'job' | 'table') => {
  const grandchild = `require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "ignore", detached: true, windowsHide: true })`
  const code =
    grandchildIn === 'table'
      ? `process.stdout.write(String(${grandchild}.pid)); setTimeout(() => {}, 60000)`
      : `process.stdin.once("data", () => { process.stdout.write(String(${grandchild}.pid)); setTimeout(() => {}, 60000) })`
  const child = cp.spawn(process.execPath, ['-e', code], { windowsHide: true })
  started.push(child)
  const grandchildPid = new Promise<number>((resolve) => {
    return child.stdout.once('data', (data) => {
      return resolve(Number(data))
    })
  })
  return { child, grandchildPid }
}

/** Waits until the helper has done what it was sent before: it takes the lines in their order, and this one ends a child. */
const waitUntilDoneBy = async (helper: ReturnType<typeof startWindowsJobHelper>) => {
  const last = cp.spawn(process.execPath, ['-e', 'setInterval(() => {}, 60000)'], { windowsHide: true })
  started.push(last)
  const exited = new Promise((resolve) => {
    return last.once('exit', resolve)
  })
  helper.add(last.pid!, Date.now() - 60_000, true)
  helper.end(last.pid!)
  await exited
}

// Each test waits for several events, one after the other
describe.runIf(isWindows)(startWindowsJobHelper.name, { timeout: 4 * EVENT_LIMIT_MS }, () => {
  beforeAll(() => {
    // Each helper adds one: node warns of a leak from the eleventh
    process.setMaxListeners(20)
  })
  afterEach(() => {
    return started.splice(0).forEach((child) => {
      return child.kill()
    })
  })

  it('should not wait for the helper, and act on what was sent before it was ready', async () => {
    const early = startChildWithGrandchild('table')
    const grandchildPid = await early.grandchildPid
    const helper = startWindowsJobHelper()
    // Not 'ready', as it would be had the start waited for it
    expect(helper.status()).toBe('starting')
    helper.add(early.child.pid!, Date.now() - 60_000, true)
    helper.end(early.child.pid!)
    expect(helper.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    expect(
      await waitUntil(() => {
        return !isAlive(grandchildPid)
      })
    ).toBe(true)
  })

  it('should end the tree of a child it added: started before, and after', async () => {
    const helper = startWindowsJobHelper()
    expect(helper.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    const before = startChildWithGrandchild('table')
    const grandchildBefore = await before.grandchildPid
    const after = startChildWithGrandchild('job')
    helper.add(before.child.pid!, Date.now() - 60_000, true)
    helper.add(after.child.pid!, Date.now() - 60_000, false)
    await waitUntilDoneBy(helper)
    after.child.stdin.write('\n')
    const grandchildAfter = await after.grandchildPid
    helper.end(before.child.pid!)
    helper.end(after.child.pid!)
    expect(
      await waitUntil(() => {
        return ![grandchildBefore, grandchildAfter].some(isAlive)
      })
    ).toBe(true)
  })

  it('should leave a released tree running, and a process started before the time given', async () => {
    const helper = startWindowsJobHelper()
    const released = startChildWithGrandchild('table')
    const reused = startChildWithGrandchild('table')
    const grandchildPids = await Promise.all([released.grandchildPid, reused.grandchildPid])
    helper.add(released.child.pid!, Date.now() - 60_000, true)
    helper.add(reused.child.pid!, Date.now() + 60_000, true)
    helper.release(released.child.pid!)
    helper.end(reused.child.pid!)
    await waitUntilDoneBy(helper)
    const areAlive = grandchildPids.map(isAlive)
    grandchildPids.filter(isAlive).forEach((pid) => {
      return process.kill(pid)
    })
    expect(areAlive).toEqual([true, true])
  })

  it('should hand over every command at once and in order, while the thread is busy', () => {
    const lines = path.join(os.tmpdir(), `bemoje-run-lines-${process.pid}-${Date.now()}`)
    onTestFinished(() => {
      return removeWhenFree(lines)
    })
    const sent = 'add 7 100 1 end 7 release 8'
    const readLines = () => {
      return fs.existsSync(lines) ? fs.readFileSync(lines, 'utf8').trim() : ''
    }
    const helper = startWindowsJobHelper(writesLines('ready', lines))
    helper.add(7, 100, true)
    helper.end(7)
    expect(helper.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    helper.release(8)
    // Never awaited: the event loop does not turn
    for (const until = Date.now() + EVENT_LIMIT_MS; readLines() !== sent && Date.now() < until;) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)
    }
    expect(readLines()).toBe(sent)
  })

  it('should send ask only while ready and Ctrl+C is taken, as the helper found it', async () => {
    const lines = path.join(os.tmpdir(), `bemoje-run-ask-lines-${process.pid}-${Date.now()}`)
    const [linesOfNotTaken, linesOfTaken] = [`${lines}-0`, `${lines}-1`]
    onTestFinished(() => {
      return removeWhenFree(linesOfNotTaken)
    })
    onTestFinished(() => {
      return removeWhenFree(linesOfTaken)
    })
    const notTaken = startWindowsJobHelper(writesLines('ready 0', linesOfNotTaken))
    expect(notTaken.ask(7, 100)).toBe(false)
    expect(notTaken.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    expect([notTaken.canAsk(), notTaken.ask(7, 100)]).toEqual([false, false])
    const taken = startWindowsJobHelper(writesLines('ready 1', linesOfTaken))
    expect(taken.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    expect([taken.canAsk(), taken.ask(7, 100)]).toEqual([true, true])
    expect(
      await waitUntil(() => {
        return fs.existsSync(linesOfTaken) && fs.readFileSync(linesOfTaken, 'utf8').trim() === 'ask 7 100'
      })
    ).toBe(true)
    expect(fs.existsSync(linesOfNotTaken)).toBe(false)
  })

  it('should ask a child by Ctrl+C, end one it cannot attach to as Ctrl+C does, and leave one started before the time given', async (context) => {
    const helper = startWindowsJobHelper()
    helper.waitWhileStarting(EVENT_LIMIT_MS)
    context.skip(!helper.canAsk(), 'Ctrl+C is ignored here')
    const start = (options: cp.SpawnOptions) => {
      const code =
        'process.on("SIGINT", () => { console.log("was asked"); process.exit(0) }); console.log("ready"); setTimeout(() => {}, 60000)'
      const child = cp.spawn(process.execPath, ['-e', code], { windowsHide: true, ...options })
      started.push(child)
      let stdout = ''
      child.stdout!.on('data', (data) => {
        return (stdout += data)
      })
      const exited = new Promise<[number | null, string]>((resolve) => {
        return child.once('exit', (exitCode) => {
          return resolve([exitCode, stdout.trim().split(/\r?\n/).join(' ')])
        })
      })
      return {
        child,
        exited,
        ready: new Promise((resolve) => {
          return child.stdout!.once('data', resolve)
        }),
      }
    }
    const startedAt = Date.now()
    const [own, noConsole, earlier] = [
      start({}),
      start({ detached: true, stdio: ['ignore', 'pipe', 'ignore'] }),
      start({}),
    ]
    await Promise.all([own.ready, noConsole.ready, earlier.ready])
    // First, so that the helper is done with it once the others have ended
    helper.ask(earlier.child.pid!, Date.now() + 60_000)
    helper.ask(own.child.pid!, startedAt)
    helper.ask(noConsole.child.pid!, startedAt)
    expect(await Promise.all([own.exited, noConsole.exited])).toEqual([
      [0, 'ready was asked'],
      [3_221_225_786, 'ready'],
    ])
    await new Promise((resolve) => {
      return setTimeout(resolve, 500)
    })
    expect(earlier.child.exitCode).toBeNull()
  })

  it('should fail where Add-Type is not allowed, and send nothing then', () => {
    const helper = startWindowsJobHelper(
      `$ExecutionContext.SessionState.LanguageMode = 'ConstrainedLanguage'\n${WINDOWS_JOB_HELPER_SCRIPT}`
    )
    // Written by the helper: when the time runs out it is 'starting', and its exit is not heard of while this waits
    expect(helper.waitWhileStarting(EVENT_LIMIT_MS)).toBe('failed')
    helper.add(1, 0, true)
  })

  it('should be starting while not ready in time, and fail when it ends', async () => {
    expect(startWindowsJobHelper('Start-Sleep 30').waitWhileStarting(100)).toBe('starting')
    const ends = startWindowsJobHelper(WRITE_READY)
    expect(ends.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    expect(
      await waitUntil(() => {
        return ends.status() === 'failed'
      })
    ).toBe(true)
  })

  it('should stop waiting, and fail, for a helper that ends or does not start before it is ready', () => {
    expect(startWindowsJobHelper('exit 1').waitWhileStarting(EVENT_LIMIT_MS)).toBe('failed')
    vi.stubEnv('SystemRoot', 'C:\\no-such-windows')
    try {
      expect(startWindowsJobHelper().waitWhileStarting(EVENT_LIMIT_MS)).toBe('failed')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('should fail by a command that cannot be sent, before the end of the helper is heard of', () => {
    const helper = startWindowsJobHelper(WRITE_READY)
    expect(helper.waitWhileStarting(EVENT_LIMIT_MS)).toBe('ready')
    // Never awaited: the event loop does not turn
    for (const until = Date.now() + EVENT_LIMIT_MS; helper.status() === 'ready' && Date.now() < until;) {
      helper.end(7)
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)
    }
    expect(helper.status()).toBe('failed')
  })

  it('should leave no status file when this process exits, also one never read', async () => {
    const uuid = crypto.randomUUID()
    const statusFile = path.join(os.tmpdir(), `bemoje-run-job-helper-${uuid}`)
    vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce(uuid)
    const once = vi.spyOn(process, 'once')
    startWindowsJobHelper(`${WRITE_READY}\n$null = [Console]::In.ReadLine()`)
    const removeOnExit = once.mock.calls.find(([event]) => {
      return event === 'exit'
    })![1] as () => void
    vi.restoreAllMocks()
    process.off('exit', removeOnExit)
    expect(
      await waitUntil(() => {
        return fs.existsSync(statusFile)
      })
    ).toBe(true)
    removeOnExit()
    expect(fs.existsSync(statusFile)).toBe(false)
  })

  it('should give each helper its own status file, named by a random UUID', () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'job-helper-status-'))
    onTestFinished(() => {
      return removeWhenFree(base)
    })
    vi.spyOn(process, 'once').mockImplementation(() => {
      return process
    })
    try {
      const [first, second] = [path.join(base, 'first'), path.join(base, 'second')]
      const writesItsStatusFile = (file: string) => {
        return `${writeWhole(file, '$env:BEMOJE_RUN_JOB_HELPER_STATUS')}\n${WRITE_READY}\nStart-Sleep 5`
      }
      const helpers = [
        startWindowsJobHelper(writesItsStatusFile(first)),
        startWindowsJobHelper(writesItsStatusFile(second)),
      ]
      expect(
        helpers.map((helper) => {
          return helper.waitWhileStarting(EVENT_LIMIT_MS)
        })
      ).toEqual(['ready', 'ready'])
      const names = [first, second].map((file) => {
        return path.basename(fs.readFileSync(file, 'utf8').trim())
      })
      const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
      expect(names[0]).not.toBe(names[1])
      names.forEach((name) => {
        return expect(name).toMatch(new RegExp(`^bemoje-run-job-helper-${uuid}$`))
      })
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('should not throw as the process exits while the status file cannot be removed', () => {
    const once = vi.spyOn(process, 'once')
    startWindowsJobHelper('exit 0')
    const atExit = once.mock.calls.find(([event]) => {
      return event === 'exit'
    })![1] as () => void
    once.mockRestore()
    const remove = vi.spyOn(fs, 'rmSync').mockImplementation(() => {
      throw new Error('EPERM: operation not permitted')
    })
    try {
      expect(atExit).not.toThrow()
      expect(remove).toHaveBeenCalled()
    } finally {
      remove.mockRestore()
    }
  })

  it('should find Windows PowerShell without SystemRoot', () => {
    const { SystemRoot } = process.env
    delete process.env.SystemRoot
    try {
      expect(startWindowsJobHelper(`${WRITE_READY}\nStart-Sleep 5`).waitWhileStarting(EVENT_LIMIT_MS)).toBe(
        'ready'
      )
    } finally {
      process.env.SystemRoot = SystemRoot
    }
  })

  it('should throw for a status file that fails to be read by other than a call of the system', () => {
    const helper = startWindowsJobHelper('Start-Sleep 30')
    const read = vi.spyOn(fs, 'readFileSync').mockImplementation(() => {
      throw new TypeError('broken')
    })
    try {
      expect(() => {
        helper.status()
      }).toThrow('broken')
    } finally {
      read.mockRestore()
    }
  })
})
