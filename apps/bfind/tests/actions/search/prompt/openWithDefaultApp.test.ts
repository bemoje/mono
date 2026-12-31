import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { openWithDefaultApp } from '../../../../src/actions/search/prompt/openWithDefaultApp'
import { vi } from 'vitest'

const os = vi.hoisted(() => {
  return { name: 'linux', runProgram: vi.fn() }
})

// No app in a test, and each OS in turn: what would be started is looked at
vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return os.name === 'windows'
    },
  }
})
vi.mock('@bemoje/os/isOSX', () => {
  return {
    isOSX: () => {
      return os.name === 'osx'
    },
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: os.runProgram }
})

const OPTIONS = { background: true, reject: false } as const

describe(openWithDefaultApp.name, () => {
  beforeEach(() => {
    return os.runProgram.mockReset()
  })

  it('should open each file with the opener of Linux', async () => {
    os.name = 'linux'
    await openWithDefaultApp(['/a/b.pdf', '/c d/e.png'])
    expect(os.runProgram.mock.calls).toEqual([
      ['xdg-open', ['/a/b.pdf'], OPTIONS],
      ['xdg-open', ['/c d/e.png'], OPTIONS],
    ])
  })

  it('should open a file with the opener of macOS', async () => {
    os.name = 'osx'
    await openWithDefaultApp(['/a/b.pdf'])
    expect(os.runProgram.mock.calls).toEqual([['open', ['/a/b.pdf'], OPTIONS]])
  })

  it('should open a file with Explorer on Windows, by its whole path with backslashes', async () => {
    os.name = 'windows'
    await openWithDefaultApp(['docs/b.pdf'])
    const [[program, [fspath], options]] = os.runProgram.mock.calls
    expect([program, options]).toEqual(['explorer.exe', OPTIONS])
    expect(fspath).toMatch(/\\docs\\b\.pdf$/)
    expect(fspath).not.toContain('/')
  })

  it('should open nothing for no files', async () => {
    await openWithDefaultApp([])
    expect(os.runProgram).not.toHaveBeenCalled()
  })
})
