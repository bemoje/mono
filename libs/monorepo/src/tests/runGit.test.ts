import { describe } from 'vitest'
import { it } from 'vitest'
import { runGit } from '../runGit'

describe(runGit.name, () => {
  it.todo('should give the lines of stdout without the empty ones')
  it.todo('should not quote a path with a non-ASCII letter')
  it.todo('should run in the given cwd, by default the repo root')
  it.todo('should reject when git exits with a code other than 0')
})
