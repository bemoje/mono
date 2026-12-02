import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTsconfigBasePathsJsonPath } from './paths'
import { it } from 'vitest'
import pathe from 'pathe'
import { vi } from 'vitest'

describe(getTsconfigBasePathsJsonPath.name, () => {
  it('should be in the root of the repo that the current working directory is in, at the time it is asked for', () => {
    const root = getRepoRootDirpath()
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(pathe.join(root, 'apps/devkit'))
    try {
      expect(getTsconfigBasePathsJsonPath()).toBe(pathe.join(root, 'tsconfig.paths.json'))
    } finally {
      cwd.mockRestore()
    }
  })
})
