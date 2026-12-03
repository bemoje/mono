import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceBuildDirpath } from '../getWorkspaceBuildDirpath'
import { it } from 'vitest'

describe(getWorkspaceBuildDirpath.name, () => {
  it("should give the dist folder in the workspace's own folder", () => {
    expect(getWorkspaceBuildDirpath({ path: '/repo/libs/string' })).toBe('/repo/libs/string/dist')
  })

  it('should give the path with forward slashes, also for a workspace path with backslashes', () => {
    expect(getWorkspaceBuildDirpath({ path: 'C:\\repo\\apps\\devkit' })).toBe('C:/repo/apps/devkit/dist')
  })
})
