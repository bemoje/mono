import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceSrcDirpath } from '../getWorkspaceSrcDirpath'
import { it } from 'vitest'

describe(getWorkspaceSrcDirpath.name, () => {
  const workspace = { path: 'C:\\repo\\libs\\string', relativePath: 'libs/string' }

  it("should give the src folder in the workspace's folder, absolute, with forward slashes", () => {
    expect(getWorkspaceSrcDirpath(workspace)).toBe('C:/repo/libs/string/src')
  })

  it('should give it as a path from the repo root', () => {
    expect(getWorkspaceSrcDirpath(workspace, 'root')).toBe('libs/string/src')
  })
})
