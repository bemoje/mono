import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getOS } from '../src/getOS'
import { isLinuxProgramInstalled } from '../src/isLinuxProgramInstalled'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(),
  }
})
vi.mock('../src/getOS', () => {
  return { getOS: vi.fn() }
})

const mockRun = vi.mocked(runProgram)
const mockGetOS = vi.mocked(getOS)

describe(isLinuxProgramInstalled.name, () => {
  beforeEach(() => {
    return vi.clearAllMocks()
  })

  it('examples', async () => {
    mockGetOS.mockReturnValue('linux')
    mockRun.mockResolvedValue({ failed: false } as never)
    assert.strictEqual(await isLinuxProgramInstalled('git'), true, 'program installed')
  })

  it('should say a program is installed when which finds it, on Linux', async () => {
    mockGetOS.mockReturnValue('linux')
    mockRun.mockResolvedValue({ failed: false } as never)
    expect(await isLinuxProgramInstalled('git')).toBe(true)
    expect(mockRun).toHaveBeenCalledWith('which', ['git'], { stdio: 'ignore', reject: false })
  })

  it('should say it is not when which does not find it, or cannot be run', async () => {
    mockGetOS.mockReturnValue('linux')
    mockRun.mockResolvedValueOnce({ failed: true } as never)
    expect(await isLinuxProgramInstalled('nonexistent')).toBe(false)
    mockRun.mockImplementationOnce(() => {
      throw new ProgramNotFoundError('The program which is not found on the PATH.')
    })
    expect(await isLinuxProgramInstalled('git')).toBe(false)
  })

  it('should give the name to which as it is, not to a shell that runs what it holds', async () => {
    mockGetOS.mockReturnValue('linux')
    mockRun.mockResolvedValue({ failed: true } as never)
    await isLinuxProgramInstalled('git; touch hacked')
    expect(mockRun).toHaveBeenCalledWith('which', ['git; touch hacked'], { stdio: 'ignore', reject: false })
  })

  it('should say no on any other system, without asking', async () => {
    for (const os of ['windows', 'osx', 'unknown'] as const) {
      mockGetOS.mockReturnValue(os as never)
      expect(await isLinuxProgramInstalled('git')).toBe(false)
    }
    expect(mockRun).not.toHaveBeenCalled()
  })

  it('should throw what says nothing of a which that is not there', async () => {
    mockGetOS.mockReturnValue('linux')
    mockRun.mockImplementationOnce(() => {
      throw new TypeError('broken')
    })
    await expect(isLinuxProgramInstalled('git')).rejects.toThrow('broken')
  })
})
