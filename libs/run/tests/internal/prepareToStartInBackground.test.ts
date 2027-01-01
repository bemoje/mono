import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { prepareToStartInBackground } from '../../src/internal/prepareToStartInBackground'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'background-'))

describe(prepareToStartInBackground.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should start the child detached, not ended with this process, not rejecting, and its output nowhere', () => {
    expect(prepareToStartInBackground({}, undefined).options).toEqual({
      stdout: 'ignore',
      stderr: 'ignore',
      detached: true,
      killDescendants: false,
      reject: false,
    })
  })

  it('should keep what the caller gave', () => {
    const options = { stdout: 'inherit', stderr: 1, killDescendants: true, reject: true } as const
    expect(prepareToStartInBackground(options, undefined).options).toEqual({ ...options, detached: true })
    expect(prepareToStartInBackground({ stdio: ['ignore', 'inherit', 2] }, undefined).options).toEqual({
      stdio: ['ignore', 'inherit', 2],
      detached: true,
      killDescendants: false,
      reject: false,
    })
  })

  it('should open a file for the output, once for both, from cwd, and close it once the child is started', () => {
    fs.writeFileSync(path.join(base, 'old.log'), 'old\n')
    const log = { file: 'old.log', append: true }
    const prepared = prepareToStartInBackground({ cwd: base, stdout: log, stderr: log }, undefined)
    const { stdout, stderr } = prepared.options as { stdout: number; stderr: number }
    expect(stdout).toBe(stderr)
    fs.writeSync(stdout, 'new\n')
    const unref = vi.fn()
    prepared.afterStart({ nodeChildProcess: { unref } } as never)
    expect(unref).toHaveBeenCalledOnce()
    expect(fs.readFileSync(path.join(base, 'old.log'), 'utf8')).toBe('old\nnew\n')
    expect(() => {
      return fs.fstatSync(stdout)
    }).toThrow()
  })

  it('should write a new file unless append, and close it also when the child did not start', () => {
    fs.writeFileSync(path.join(base, 'a.log'), 'old\n')
    const prepared = prepareToStartInBackground({ stdout: { file: path.join(base, 'a.log') } }, undefined)
    prepared.afterStart(undefined)
    expect(fs.readFileSync(path.join(base, 'a.log'), 'utf8')).toBe('')
  })

  it('should throw for what keeps this process waiting for the child', () => {
    for (const [options, what] of [
      [{ stdout: 'pipe' }, 'piped stdout'],
      [{ stderr: 'overlapped' }, 'piped stderr'],
      [{ stdio: 'pipe' }, 'piped stdio'],
      [{ stdio: ['ignore', 'pipe', 'ignore'] }, 'piped stdio'],
      [{ ipc: true }, 'IPC channel'],
      [{ ipcInput: 'x' }, 'IPC channel'],
      [{ gracefulCancel: true }, 'IPC channel'],
    ] as const) {
      expect(() => {
        return prepareToStartInBackground(options as object, undefined)
      }).toThrow(
        new TypeError(`A child in the background has no ${what}: it would keep this process waiting for it.`)
      )
    }
    expect(() => {
      return prepareToStartInBackground({}, () => {})
    }).toThrow(/has no onLine/)
  })
})
