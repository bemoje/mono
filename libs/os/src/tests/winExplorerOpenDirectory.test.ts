import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { isWindows } from '../isWindows'
import { it } from 'vitest'
import { runProgram } from '@bemoje/node/runProgram'
import { vi } from 'vitest'
import { winExplorerOpenDirectory } from '../winExplorerOpenDirectory'

vi.mock('fs-extra', () => {
  return { default: { exists: vi.fn(), stat: vi.fn() } }
})
vi.mock('@bemoje/node/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('../isWindows', () => {
  return { isWindows: vi.fn() }
})

const mockFs = vi.mocked(fs)
const mockRun = vi.mocked(runProgram)
const mockIsWindows = vi.mocked(isWindows)

/** A path that exists: a file or a folder. */
const exists = (isFile: boolean) => {
  mockIsWindows.mockReturnValue(true)
  mockFs.exists.mockResolvedValue(true as never)
  mockFs.stat.mockResolvedValue({ isFile: () => isFile } as never)
}

describe(winExplorerOpenDirectory.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRun.mockResolvedValue({ exitCode: 1 } as never)
  })

  it('examples', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:\\Users')
    assert.strictEqual(mockRun.mock.calls.length, 1, 'explorer started')
  })

  it('should open a folder in Explorer, on its own, and resolve once Explorer has taken it', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:\\Users')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users'], { detached: true, stdio: 'ignore' })
  })

  it('should give Explorer the folder with backslashes, which it needs', async () => {
    exists(false)
    await winExplorerOpenDirectory('C:/Users/me')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users\\me'], { detached: true, stdio: 'ignore' })
  })

  it('should open the folder of a file', async () => {
    exists(true)
    await winExplorerOpenDirectory('C:\\Users\\file.txt')
    expect(mockRun).toHaveBeenCalledWith('explorer.exe', ['C:\\Users'], { detached: true, stdio: 'ignore' })
  })

  it('should throw when not on Windows, before anything else', async () => {
    mockIsWindows.mockReturnValue(false)
    await expect(winExplorerOpenDirectory('C:\\Users')).rejects.toThrow('Not Windows OS')
    expect(mockIsWindows).toHaveBeenCalledOnce()
    expect(mockFs.exists).not.toHaveBeenCalled()
  })

  it('should throw when the path does not exist', async () => {
    mockIsWindows.mockReturnValue(true)
    mockFs.exists.mockResolvedValue(false as never)
    await expect(winExplorerOpenDirectory('C:\\NonExistent')).rejects.toThrow('Path does not exist')
    expect(mockFs.exists).toHaveBeenCalledWith('C:\\NonExistent')
    expect(mockFs.stat).not.toHaveBeenCalled()
    expect(mockRun).not.toHaveBeenCalled()
  })
})
