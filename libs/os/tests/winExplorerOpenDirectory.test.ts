import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isWindows } from '../src/isWindows'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'
import { winExplorerOpenDirectory } from '../src/winExplorerOpenDirectory'

vi.mock('node:fs', () => {
  return { default: { existsSync: vi.fn(), promises: { stat: vi.fn() } } }
})
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(),
  }
})
vi.mock('../src/isWindows', () => {
  return { isWindows: vi.fn() }
})

const mockFs = vi.mocked(fs, true)
const mockRun = vi.mocked(runProgram)
const mockIsWindows = vi.mocked(isWindows)

/** A path that exists: a file or a directory. */
const exists = (isFile: boolean) => {
  mockIsWindows.mockReturnValue(true)
  mockFs.existsSync.mockReturnValue(true)
  mockFs.promises.stat.mockResolvedValue({
    isFile: () => {
      return isFile
    },
  } as never)
}

const unref = vi.fn()
const asOnItsOwn = { detached: true, stdio: 'ignore', reject: false }

describe(winExplorerOpenDirectory.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRun.mockImplementation(() => {
      return Object.assign(Promise.resolve({ exitCode: 1 }), { nodeChildProcess: { unref } }) as never
    })
  })

  it('examples', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:\\Users')
    assert.strictEqual(mockRun.mock.calls.length, 1, 'explorer started')
  })

  it('should open a directory in Explorer, on its own, and resolve once Explorer has taken it', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:\\Users')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users'], asOnItsOwn)
    expect(unref).toHaveBeenCalledOnce()
  })

  it('should give Explorer the directory with backslashes, which it needs', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:/Users/me')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users\\me'], asOnItsOwn)
  })

  it('should open the directory of a file', async () => {
    exists(true)
    await winExplorerOpenDirectory('C:\\Users\\file.txt')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users'], asOnItsOwn)
  })

  it('should throw when not on Windows, before anything else', async () => {
    mockIsWindows.mockReturnValue(false)
    await expect(winExplorerOpenDirectory('C:\\Users')).rejects.toThrow('Not Windows OS')
    expect(mockIsWindows).toHaveBeenCalledOnce()
    expect(mockFs.existsSync).not.toHaveBeenCalled()
  })

  it('should throw when the path does not exist', async () => {
    mockIsWindows.mockReturnValue(true)
    mockFs.existsSync.mockReturnValue(false)
    await expect(winExplorerOpenDirectory('C:\\NonExistent')).rejects.toThrow('Path does not exist')
    expect(mockFs.existsSync).toHaveBeenCalledWith('C:\\NonExistent')
    expect(mockFs.promises.stat).not.toHaveBeenCalled()
    expect(mockRun).not.toHaveBeenCalled()
  })
})
