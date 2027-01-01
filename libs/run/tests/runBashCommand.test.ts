import { onTestFinished } from 'vitest'
import type * as Script from '../src/internal/WINDOWS_JOB_HELPER_SCRIPT'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runBashCommand } from '../src/runBashCommand'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// As on a busy machine
vi.mock('../src/internal/WINDOWS_JOB_HELPER_SCRIPT', async (importOriginal) => {
  const { WINDOWS_JOB_HELPER_SCRIPT } = await importOriginal<typeof Script>()
  return { WINDOWS_JOB_HELPER_SCRIPT: `Start-Sleep 5\n${WINDOWS_JOB_HELPER_SCRIPT}` }
})

const EVENT_LIMIT_MS = 30_000

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

// On Windows only: elsewhere no helper ends a tree
describe.runIf(process.platform === 'win32')(runBashCommand.name, { timeout: 3 * EVENT_LIMIT_MS }, () => {
  it('should end what msys orphans also when the job helper is slow to be ready', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'run-bash-'))
    onTestFinished(() => {
      return removeWhenFree(directory)
    })
    const pidFile = path.join(directory, 'child.pid')
    const stays = "require('fs').writeFileSync('child.pid', String(process.pid)); setTimeout(() => {}, 600000)"
    const code = '"$1" -e "$2" & until [ -s child.pid ]; do sleep 0.05; done; echo up; wait'
    const node = process.execPath.replaceAll('\\', '/')
    let pid: number | undefined
    try {
      const up = Promise.withResolvers<string>()
      const child = runBashCommand(code, [node, stays], { cwd: directory, reject: false, onLine: up.resolve })
      await up.promise
      pid = Number(fs.readFileSync(pidFile, 'utf8'))
      child.kill('SIGKILL')
      await vi.waitFor(
        () => {
          expect(isAlive(pid!)).toBe(false)
        },
        { timeout: EVENT_LIMIT_MS }
      )
      await child
    } finally {
      if (pid && isAlive(pid)) {
        process.kill(pid)
      }
    }
  })
})
