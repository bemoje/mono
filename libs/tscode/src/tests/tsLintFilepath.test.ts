import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runProgramSync } from '@bemoje/node/runProgramSync'
import { tsLintFilepath } from '../tsLintFilepath'
import { vi } from 'vitest'

// No real run of ESLint in the tests
vi.mock('@bemoje/node/runProgramSync', () => {
  return { runProgramSync: vi.fn() }
})
const mockRun = vi.mocked(runProgramSync)

describe(tsLintFilepath.name, () => {
  beforeEach(() => mockRun.mockReset())

  it('examples', () => {
    expect(() => {
      // Does not throw, also when eslint cannot be run
      mockRun.mockImplementationOnce(() => {
        throw new Error('ENOENT')
      })
      tsLintFilepath('test.ts')
      tsLintFilepath('test.ts')
      assert.strictEqual(mockRun.mock.calls.length, 2, 'ran twice')
    }).not.toThrow()
  })

  it('should run eslint with --fix on the file, through yarn, quietly', () => {
    tsLintFilepath('/path/to/file.ts')
    expect(mockRun).toHaveBeenCalledWith('yarn', ['run', 'eslint', '--fix', '/path/to/file.ts'], {
      stdio: 'ignore',
    })
  })

  it('should give a path with spaces to eslint as one path', () => {
    tsLintFilepath('path with spaces/file.ts')
    expect(mockRun).toHaveBeenCalledWith('yarn', ['run', 'eslint', '--fix', 'path with spaces/file.ts'], {
      stdio: 'ignore',
    })
  })

  it('should give an empty path as one, so that eslint does not fix every file instead', () => {
    tsLintFilepath('')
    expect(mockRun).toHaveBeenCalledWith('yarn', ['run', 'eslint', '--fix', ''], { stdio: 'ignore' })
  })

  it('should suppress all errors silently', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockRun.mockImplementationOnce(() => {
      throw new Error('Command failed')
    })
    expect(() => tsLintFilepath('test.ts')).not.toThrow()
    expect(consoleSpy).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
