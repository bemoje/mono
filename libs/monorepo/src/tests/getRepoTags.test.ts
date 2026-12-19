import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoTags } from '../getRepoTags'
import { getWorkspaces } from '../getWorkspaces'
import { globsOf } from '@bemoje/tags/globsOf'
import { it } from 'vitest'
import repo from '../../../../repo.config.ts'
import { vi } from 'vitest'

vi.mock('../getWorkspaces')
vi.mock('../readIgnoreFileGlobs', () => {
  return {
    readIgnoreFileGlobs: () => {
      return { globs: ['**/node_modules/**'], problems: [] }
    },
  }
})

describe(getRepoTags.name, () => {
  it('should give globs and no problems for the vitest tests and coverage tags of repo.config.ts', () => {
    vi.mocked(getWorkspaces).mockReturnValue([
      createTestWorkspace('@fix/a', 'libs/a'),
      createTestWorkspace('@fix/app', 'apps/app'),
    ])
    const { tags, problems } = getRepoTags(repo)
    expect(problems).toEqual([])
    expect(globsOf(tags, ...repo.tools.vitest.tests).ok).toBe(true)
    expect(globsOf(tags, ...repo.tools.vitest.coverage).ok).toBe(true)
  })
})
