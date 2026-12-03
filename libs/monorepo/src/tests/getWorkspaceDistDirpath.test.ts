import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceDistDirpath } from '../getWorkspaceDistDirpath'
import { it } from 'vitest'

describe(getWorkspaceDistDirpath.name, () => {
  it('should give the folder in .dist of the repo root that has the path of the workspace', () => {
    expect(getWorkspaceDistDirpath('/repo', { relativePath: 'libs/string' })).toBe('/repo/.dist/libs/string')
    expect(getWorkspaceDistDirpath('/repo', { relativePath: 'apps/devkit' })).toBe('/repo/.dist/apps/devkit')
  })

  it('should give the path with forward slashes, also for a root with backslashes', () => {
    expect(getWorkspaceDistDirpath('C:\\repo', { relativePath: 'libs/string' })).toBe('C:/repo/.dist/libs/string')
  })
})
