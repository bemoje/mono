import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import endWhatExitedChildLeftRunningOnWindows from './endWhatExitedChildLeftRunningOnWindows'
import { execa } from 'execa'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('execa', async (importOriginal) => {
  const original = await importOriginal<typeof import('execa')>()
  return { ...original, execa: vi.fn(original.execa) }
})

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/**
 * A child that starts a grandchild that does not end with it (detached, hidden), and exits: what the child left
 * behind. Resolves with the child's id, the times around its life, and the grandchild's id.
 */
async function leaveBehind() {
  const script = [
    'const cp = require("child_process")',
    'const grandchild = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "ignore", detached: true, windowsHide: true })',
    'grandchild.unref()',
    'console.log(grandchild.pid)',
  ].join('\n')
  const child = cp.spawn(process.execPath, ['-e', script], {
    stdio: ['ignore', 'pipe', 'ignore'],
    windowsHide: true,
  })
  const startedAt = Date.now()
  let stdout = ''
  child.stdout.on('data', (chunk) => (stdout += chunk))
  const exitedAt = await new Promise<number>((resolve) => child.once('exit', () => resolve(Date.now())))
  return { childPid: child.pid!, startedAt, exitedAt, grandchild: Number(stdout.trim()) }
}

describe(endWhatExitedChildLeftRunningOnWindows.name, () => {
  afterEach(() => vi.mocked(execa).mockClear())

  it('should read the table in a hidden PowerShell, with the window of the child, and give the ids it ended', async () => {
    vi.mocked(execa).mockResolvedValueOnce({ stdout: '123\r\n\r\n456\r\n' } as never)
    expect(await endWhatExitedChildLeftRunningOnWindows(42, 1000, 2000)).toEqual([123, 456])
    const [file, args, options] = vi.mocked(execa).mock.calls[0] as unknown as [string, string[], object]
    expect(file).toBe('powershell.exe')
    expect(options).toEqual({ reject: false, stdin: 'ignore', windowsHide: true })
    const script = args.at(-1)!
    // Date.now() 1000 and 2000 as a FILETIME
    expect(script).toContain('$from = [long]116444736010000000')
    expect(script).toContain('$until = [long]116444736020000000')
    expect(script).toContain('$_.Parent -eq 42 -and')
  })

  it('should end nothing and not reject when PowerShell cannot be started', async () => {
    vi.mocked(execa).mockRejectedValueOnce(new Error('ENOENT'))
    expect(await endWhatExitedChildLeftRunningOnWindows(42, 1000, 2000)).toEqual([])
  })

  describe.runIf(process.platform === 'win32')('on Windows, for real', () => {
    it('should end what the child left behind', async () => {
      const { childPid, startedAt, exitedAt, grandchild } = await leaveBehind()
      try {
        expect(isAlive(grandchild)).toBe(true)
        expect(await endWhatExitedChildLeftRunningOnWindows(childPid, startedAt + 1, exitedAt)).toEqual([
          grandchild,
        ])
        expect(isAlive(grandchild)).toBe(false)
      } finally {
        if (isAlive(grandchild)) {
          process.kill(grandchild)
        }
      }
    }, 30000)

    it('should leave alone a process with that parent id that was not created while that child lived', async () => {
      const { childPid, startedAt, exitedAt, grandchild } = await leaveBehind()
      try {
        // As if the id were another process's, one that lived before or after the child
        expect(await endWhatExitedChildLeftRunningOnWindows(childPid, exitedAt + 1, exitedAt + 60000)).toEqual([])
        expect(await endWhatExitedChildLeftRunningOnWindows(childPid, startedAt - 60000, startedAt - 1)).toEqual(
          []
        )
        expect(isAlive(grandchild)).toBe(true)
      } finally {
        process.kill(grandchild)
      }
    }, 30000)
  })
})
