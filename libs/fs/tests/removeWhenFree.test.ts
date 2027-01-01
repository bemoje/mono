import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { onTestFinished } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '../src/removeWhenFree'
import { vi } from 'vitest'

// Holds the file as no other may delete it, says so, and lets go when its input ends
async function holdOnWindows(filepath: string): Promise<{ release: () => void }> {
  const script = `$file = [IO.File]::Open('${filepath}', 'Open', 'Read', 'None'); 'held'; $null = [Console]::In.ReadLine()`
  const holder = cp.spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    stdio: ['pipe', 'pipe', 'ignore'],
    windowsHide: true,
  })
  const ended = new Promise((resolve) => {
    return holder.once('close', resolve)
  })
  onTestFinished(async () => {
    holder.stdin.end()
    await ended
  })
  await new Promise((resolve, reject) => {
    holder.stdout.once('data', resolve)
    holder.once('close', reject)
  })
  return {
    release: () => {
      holder.stdin.end()
    },
  }
}

describe(removeWhenFree.name, () => {
  let directory: string
  let filepath: string

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'remove-when-free-'))
    filepath = path.join(directory, 'held.txt')
    fs.writeFileSync(filepath, 'text')
    // Not in afterEach, which runs before a test lets go of the file
    const made = directory
    onTestFinished(() => {
      return removeWhenFree(made)
    })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should remove a directory with all in it', async () => {
    await removeWhenFree(directory)
    expect(fs.existsSync(directory)).toBe(false)
  })

  it('should remove a file', async () => {
    await removeWhenFree(filepath)
    expect(fs.readdirSync(directory)).toEqual([])
  })

  it('should take a path that leads nowhere', async () => {
    await expect(removeWhenFree(path.join(directory, 'none'))).resolves.toBeUndefined()
  })

  describe.runIf(process.platform === 'win32')('a file that another process holds', { timeout: 30_000 }, () => {
    it('should be removed once it is released', async () => {
      const holder = await holdOnWindows(filepath)
      const removal = removeWhenFree(directory)
      setTimeout(holder.release, 300)
      await removal
      expect(fs.existsSync(directory)).toBe(false)
    })

    it('should fail after the limit with an error that names it', async () => {
      await holdOnWindows(filepath)
      await expect(removeWhenFree(directory, { timeoutMs: 300 })).rejects.toThrow('held.txt')
      expect(fs.existsSync(filepath)).toBe(true)
    })
  })

  describe.each([
    ['win32', 'EPERM', 2],
    ['win32', 'EACCES', 2],
    ['linux', 'EBUSY', 2],
    ['linux', 'ENOTEMPTY', 2],
    ['linux', 'EPERM', 1],
    ['win32', 'ENOTDIR', 1],
  ])('on %s with %s', (platform, code, tries) => {
    it(`should try ${tries} times`, async () => {
      const original = Object.getOwnPropertyDescriptor(process, 'platform')!
      onTestFinished(() => {
        Object.defineProperty(process, 'platform', original)
      })
      Object.defineProperty(process, 'platform', { ...original, value: platform })
      const rm = vi.spyOn(fs.promises, 'rm')
      rm.mockRejectedValueOnce(Object.assign(new Error(code), { code })).mockResolvedValueOnce()
      const removal = removeWhenFree(filepath)
      await (tries === 1 ? expect(removal).rejects.toThrow(code) : removal)
      expect(rm).toHaveBeenCalledTimes(tries)
    })
  })
})
