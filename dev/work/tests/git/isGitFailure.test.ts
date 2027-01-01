import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isGitFailure } from '../../src/git/isGitFailure'
import { it } from 'vitest'
import { PROCESS_TEST_MS } from '../helpers/limits'
import { readGit } from '../../src/git/readGit'
import { runGit } from '../../src/git/runGit'
import { useTempRepo } from '../helpers/tempRepo'

const repo = useTempRepo()

// The errors are told by their names, which another package gives them
describe(isGitFailure.name, { timeout: PROCESS_TEST_MS }, () => {
  it('should say yes to what git throws where there is no repository, waited for or not', async () => {
    const errorOf = (error: unknown) => {
      return error
    }
    let waitedFor: unknown
    try {
      runGit(['rev-parse', 'HEAD'], repo.path)
    } catch (error) {
      waitedFor = error
    }
    const asked = await readGit(['rev-parse', 'HEAD'], repo.path).catch(errorOf)
    expect([waitedFor, asked].map(isGitFailure)).toEqual([true, true])
  })

  it('should say yes to a git that is not installed, and no to a bug', () => {
    expect(isGitFailure(new ProgramNotFoundError('git'))).toBe(true)
    expect(isGitFailure(new TypeError('broken'))).toBe(false)
  })
})
