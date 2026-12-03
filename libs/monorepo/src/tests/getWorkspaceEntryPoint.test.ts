import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceEntryPoint } from '../getWorkspaceEntryPoint'
import { it } from 'vitest'

const workspace = (relativePath: string): Workspace => {
  return {
    name: relativePath,
    path: `/repo/${relativePath}`,
    relativePath,
    origin: relativePath.split('/')[0],
    packageJson: {},
  }
}

describe(getWorkspaceEntryPoint.name, () => {
  it('should be src/main.ts of an app and src/index.ts of a lib', () => {
    expect(getWorkspaceEntryPoint(workspace('apps/app'))).toBe('apps/app/src/main.ts')
    expect(getWorkspaceEntryPoint(workspace('libs/a'))).toBe('libs/a/src/index.ts')
  })
})
