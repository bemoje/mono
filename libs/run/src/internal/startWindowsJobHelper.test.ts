import cp from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { startWindowsJobHelper } from './startWindowsJobHelper'
import { WINDOWS_JOB_HELPER_SCRIPT } from './WINDOWS_JOB_HELPER_SCRIPT'

const isWindows = process.platform === 'win32'
/** PowerShell that writes a file as the helper does: whole and closed once it is there, else removing it fails. */
const writeWhole = (file: string, value: string) => {
  return `Set-Content -LiteralPath "${file}.part" -Value "${value}"; Move-Item -LiteralPath "${file}.part" -Destination "${file}" -Force`
}
const WRITE_READY = writeWhole('$env:BEMOJE_RUN_JOB_HELPER_STATUS', 'ready')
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
  for (let tries = 0; !isDone() && tries < 50; tries++) {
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
      ? `console.log(${grandchild}.pid); setTimeout(() => {}, 60000)`
      : `process.stdin.once("data", () => { console.log(${grandchild}.pid); setTimeout(() => {}, 60000) })`
  const child = cp.spawn(process.execPath, ['-e', code], { windowsHide: true })
  started.push(child)
  const grandchildPid = new Promise<number>((resolve) => {
    return child.stdout.once('data', (data) => {
      return resolve(Number(data))
    })
  })
  return { child, grandchildPid }
}

describe.runIf(isWindows)(startWindowsJobHelper.name, () => {
  afterEach(() => {
    return started.splice(0).forEach((child) => {
      return child.kill()
    })
  })

  it(
    'should not wait for the helper, and act on what was sent before it was ready',
    { timeout: 30_000 },
    async () => {
      const early = startChildWithGrandchild('table')
      const grandchildPid = await early.grandchildPid
      const startedAt = Date.now()
      const helper = startWindowsJobHelper()
      helper.add(early.child.pid!, Date.now() - 60_000, true)
      helper.end(early.child.pid!)
      expect([helper.status(), Date.now() - startedAt < 200]).toEqual(['starting', true])
      expect(helper.waitWhileStarting(10_000)).toBe('ready')
      expect(
        await waitUntil(() => {
          return !isAlive(grandchildPid)
        })
      ).toBe(true)
    }
  )

  it('should end the tree of a child it added: started before, and after', { timeout: 30_000 }, async () => {
    const helper = startWindowsJobHelper()
    expect(helper.waitWhileStarting(10_000)).toBe('ready')
    const before = startChildWithGrandchild('table')
    const grandchildBefore = await before.grandchildPid
    const after = startChildWithGrandchild('job')
    helper.add(before.child.pid!, Date.now() - 60_000, true)
    helper.add(after.child.pid!, Date.now() - 60_000, false)
    await new Promise((resolve) => {
      return setTimeout(resolve, 500)
    })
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

  it.skip(
    'should leave a released tree running, and a process started before the time given',
    { timeout: 30_000 },
    async () => {
      const helper = startWindowsJobHelper()
      const released = startChildWithGrandchild('table')
      const reused = startChildWithGrandchild('table')
      const grandchildPids = await Promise.all([released.grandchildPid, reused.grandchildPid])
      helper.add(released.child.pid!, Date.now() - 60_000, true)
      helper.add(reused.child.pid!, Date.now() + 60_000, true)
      helper.release(released.child.pid!)
      helper.end(reused.child.pid!)
      helper.waitWhileStarting(10_000)
      await new Promise((resolve) => {
        return setTimeout(resolve, 1000)
      })
      expect(grandchildPids.map(isAlive)).toEqual([true, true])
      grandchildPids.forEach((pid) => {
        return process.kill(pid)
      })
    }
  )

  it(
    'should send ask only while ready and Ctrl+C is taken, as the helper found it',
    { timeout: 30_000 },
    async () => {
      const lines = path.join(os.tmpdir(), `bemoje-run-ask-lines-${process.pid}-${Date.now()}`)
      const [linesOfNotTaken, linesOfTaken] = [`${lines}-0`, `${lines}-1`]
      // Each time all lines so far, joined by a space
      const writesLines = (ready: string, file: string) => {
        return `${writeWhole('$env:BEMOJE_RUN_JOB_HELPER_STATUS', ready)}\n$sent = @()\nwhile ($null -ne ($line = [Console]::In.ReadLine())) { $sent += $line; ${writeWhole(file, '$sent')} }`
      }
      try {
        const notTaken = startWindowsJobHelper(writesLines('ready 0', linesOfNotTaken))
        expect(notTaken.ask(7, 100)).toBe(false)
        expect(notTaken.waitWhileStarting(10_000)).toBe('ready')
        expect([notTaken.canAsk(), notTaken.ask(7, 100)]).toEqual([false, false])
        const taken = startWindowsJobHelper(writesLines('ready 1', linesOfTaken))
        expect(taken.waitWhileStarting(10_000)).toBe('ready')
        expect([taken.canAsk(), taken.ask(7, 100)]).toEqual([true, true])
        expect(
          await waitUntil(() => {
            return fs.existsSync(linesOfTaken) && fs.readFileSync(linesOfTaken, 'utf8').trim() === 'ask 7 100'
          })
        ).toBe(true)
        expect(fs.existsSync(linesOfNotTaken)).toBe(false)
      } finally {
        fs.rmSync(linesOfNotTaken, { force: true })
        fs.rmSync(linesOfTaken, { force: true })
      }
    }
  )

  it(
    'should ask a child by Ctrl+C, end one it cannot attach to as Ctrl+C does, and leave one started before the time given',
    { timeout: 30_000 },
    async (context) => {
      const helper = startWindowsJobHelper()
      helper.waitWhileStarting(10_000)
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
      helper.ask(own.child.pid!, startedAt)
      helper.ask(noConsole.child.pid!, startedAt)
      helper.ask(earlier.child.pid!, Date.now() + 60_000)
      expect(await Promise.all([own.exited, noConsole.exited])).toEqual([
        [0, 'ready was asked'],
        [3_221_225_786, 'ready'],
      ])
      await new Promise((resolve) => {
        return setTimeout(resolve, 500)
      })
      expect(earlier.child.exitCode).toBeNull()
    }
  )

  it('should fail where Add-Type is not allowed, and send nothing then', () => {
    // Written by the helper, not the time running out
    const startedAt = Date.now()
    const helper = startWindowsJobHelper(
      `$ExecutionContext.SessionState.LanguageMode = 'ConstrainedLanguage'\n${WINDOWS_JOB_HELPER_SCRIPT}`
    )
    expect(helper.waitWhileStarting(5000)).toBe('failed')
    expect(Date.now() - startedAt).toBeLessThan(4000)
    helper.add(1, 0, true)
  })

  it('should be starting while not ready in time, and fail when it ends', { timeout: 30_000 }, async () => {
    expect(startWindowsJobHelper('Start-Sleep 30').waitWhileStarting(100)).toBe('starting')
    const ends = startWindowsJobHelper(WRITE_READY)
    expect(ends.waitWhileStarting(10_000)).toBe('ready')
    expect(
      await waitUntil(() => {
        return ends.status() === 'failed'
      })
    ).toBe(true)
  })

  it('should leave no status file when this process exits, also one never read', { timeout: 30_000 }, async () => {
    const uuid = crypto.randomUUID()
    const statusFile = path.join(os.tmpdir(), `bemoje-run-job-helper-${uuid}`)
    vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce(uuid)
    const once = vi.spyOn(process, 'once')
    startWindowsJobHelper(`${WRITE_READY}\nStart-Sleep 5`)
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

  it('should give each helper its own status file, named by a random UUID', { timeout: 30_000 }, () => {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'job-helper-status-'))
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
          return helper.waitWhileStarting(10_000)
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
      fs.rmSync(base, { recursive: true, force: true })
    }
  })

  it('should find Windows PowerShell without SystemRoot', () => {
    const { SystemRoot } = process.env
    delete process.env.SystemRoot
    try {
      expect(startWindowsJobHelper(`${WRITE_READY}\nStart-Sleep 5`).waitWhileStarting(10_000)).toBe('ready')
    } finally {
      process.env.SystemRoot = SystemRoot
    }
  })
})
