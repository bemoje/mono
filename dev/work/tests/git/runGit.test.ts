import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { PROCESS_TEST_MS } from '../helpers/limits'
import { isGitFailure } from '../../src/git/isGitFailure'
import { runGitWithin } from '../../src/git/runGit'

describe(runGitWithin.name, { timeout: PROCESS_TEST_MS }, () => {
  it('should give up a git whose output another process holds, with an error that is no answer of git', () => {
    // Git ends at once, and leaves a process that has its output
    const args = ['-c', 'alias.leave=!sleep 5 &', 'leave']
    let thrown: unknown

    try {
      runGitWithin(1000)(args, process.cwd())
    } catch (error) {
      thrown = error
    }

    expect(thrown).toMatchObject({ message: expect.stringContaining('did not end in 1 s') })
    expect(isGitFailure(thrown)).toBe(false)
  })

  it('should throw what git throws when git fails in time', () => {
    expect(() => {
      return runGitWithin(PROCESS_TEST_MS)(['rev-parse', '--verify', 'refs/heads/none-such'], process.cwd())
    }).toThrow(expect.objectContaining({ exitCode: 128 }))
  })
})
