import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceExamplesDirpath } from '../getWorkspaceExamplesDirpath'
import { it } from 'vitest'

describe(getWorkspaceExamplesDirpath.name, () => {
  const workspace = { path: 'C:\\repo\\libs\\string', relativePath: 'libs/string' }

  it("should give the examples folder in the workspace's folder, beside src, absolute, with forward slashes", () => {
    expect(getWorkspaceExamplesDirpath(workspace)).toBe('C:/repo/libs/string/examples')
  })

  it('should give it as a path from the repo root', () => {
    expect(getWorkspaceExamplesDirpath(workspace, 'root')).toBe('libs/string/examples')
  })
})
