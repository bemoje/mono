import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoConfigFilepath } from '../getRepoConfigFilepath'
import { it } from 'vitest'

describe(getRepoConfigFilepath.name, () => {
  it('should give the path of repo.config.ts in the root, with forward slashes', () => {
    expect(getRepoConfigFilepath('C:\\repo')).toBe('C:/repo/repo.config.ts')
    expect(getRepoConfigFilepath('/repo/')).toBe('/repo/repo.config.ts')
  })
})
