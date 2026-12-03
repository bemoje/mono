import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspacePackageJsonPath } from '../getWorkspacePackageJsonPath'
import { it } from 'vitest'

describe(getWorkspacePackageJsonPath.name, () => {
  const workspace = { path: 'C:/repo/libs/string', relativePath: 'libs/string' }

  it("should give the package.json in the workspace's folder, absolute", () => {
    expect(getWorkspacePackageJsonPath(workspace)).toBe('C:/repo/libs/string/package.json')
  })

  it('should give it as a path from the repo root', () => {
    expect(getWorkspacePackageJsonPath(workspace, 'root')).toBe('libs/string/package.json')
  })
})
