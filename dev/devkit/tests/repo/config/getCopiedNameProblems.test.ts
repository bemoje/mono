import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCopiedNameProblems } from '../../../src/repo/config/getCopiedNameProblems'
import { getRepoTags } from '../../../src/repo/config/getRepoTags'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'

describe(getCopiedNameProblems.name, () => {
  it('should find no file that writes a name of repo.config.ts otherwise, in this repo', () => {
    expect(getCopiedNameProblems(getRepoTags(repo).tags)).toEqual([])
  })
})
