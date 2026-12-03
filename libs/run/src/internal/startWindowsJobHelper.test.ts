import WINDOWS_JOB_HELPER_SCRIPT from './WINDOWS_JOB_HELPER_SCRIPT'
import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import startWindowsJobHelper from './startWindowsJobHelper'
import { vi } from 'vitest'

const isWindows = process.platform === 'win32'
const WRITE_READY = 'Set-Content -LiteralPath $env:BEMOJE_RUN_JOB_HELPER_STATUS -Value ready'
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
    await new Promise((resolve) => setTimeout(resolve, 100))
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
  const grandchildPid = new Promise<number>((resolve) =>
    child.stdout.once('data', (data) => resolve(Number(data)))
  )
  return { child, grandchildPid }
}

describe.runIf(isWindows)(startWindowsJobHelper.name, () => {
  afterEach(() => started.splice(0).forEach((child) => child.kill()))

  it('should end the tree of a child it added: started before, and after', { timeout: 30_000 }, async () => {
    const helper = startWindowsJobHelper()
    expect(helper.status()).toBe('ready')
    const before = startChildWithGrandchild('table')
    const grandchildBefore = await before.grandchildPid
    const after = startChildWithGrandchild('job')
    helper.add(before.child.pid!, Date.now() - 60_000, true)
    helper.add(after.child.pid!, Date.now() - 60_000, false)
    await new Promise((resolve) => setTimeout(resolve, 500))
    after.child.stdin.write('\n')
    const grandchildAfter = await after.grandchildPid
    helper.end(before.child.pid!)
    helper.end(after.child.pid!)
    expect(await waitUntil(() => ![grandchildBefore, grandchildAfter].some(isAlive))).toBe(true)
  })

  it(
    'should leave a released tree running, and a process started before the time given',
    { timeout: 30_000 },
    async () => {
      const helper = startWindowsJobHelper()
      const released = startChildWithGrandchild('table')
      const reused = startChildWithGrandchild('table')
      const grandchildPids = await Promise.all([released.grandchildPid, reused.grandchildPid])
      helper.add(released.child.pid!, Date.now() - 60_000, true)
      helper.add(reused.child.pid!, Date.now() + 60_000, true)
      await new Promise((resolve) => setTimeout(resolve, 500))
      helper.release(released.child.pid!)
      helper.end(reused.child.pid!)
      await new Promise((resolve) => setTimeout(resolve, 1000))
      expect(grandchildPids.map(isAlive)).toEqual([true, true])
      grandchildPids.forEach((pid) => process.kill(pid))
    }
  )

  it('should fail where Add-Type is not allowed, and send nothing then', () => {
    // Written by the helper, not the time running out
    const startedAt = Date.now()
    const helper = startWindowsJobHelper(
      `$ExecutionContext.SessionState.LanguageMode = 'ConstrainedLanguage'\n${WINDOWS_JOB_HELPER_SCRIPT}`,
      5000
    )
    expect(helper.status()).toBe('failed')
    expect(Date.now() - startedAt).toBeLessThan(4000)
    helper.add(1, 0, true)
  })

  it('should fail when the helper is not ready in time, or ends', { timeout: 30_000 }, async () => {
    expect(startWindowsJobHelper('Start-Sleep 30', 100).status()).toBe('failed')
    const ends = startWindowsJobHelper(WRITE_READY)
    expect(ends.status()).toBe('ready')
    expect(await waitUntil(() => ends.status() === 'failed')).toBe(true)
  })

  it('should keep waiting while the status file cannot be read', () => {
    const now = Date.now()
    const unreadable = path.join(os.tmpdir(), `bemoje-run-job-helper-${process.pid}-${now}`)
    fs.mkdirSync(unreadable)
    try {
      vi.spyOn(Date, 'now').mockReturnValueOnce(now)
      expect(startWindowsJobHelper('Start-Sleep 30', 300).status()).toBe('failed')
    } finally {
      vi.restoreAllMocks()
      fs.rmSync(unreadable, { recursive: true, force: true })
    }
  })

  it('should find Windows PowerShell without SystemRoot', () => {
    const { SystemRoot } = process.env
    delete process.env.SystemRoot
    try {
      expect(startWindowsJobHelper(`${WRITE_READY}\nStart-Sleep 5`).status()).toBe('ready')
    } finally {
      process.env.SystemRoot = SystemRoot
    }
  })
})
