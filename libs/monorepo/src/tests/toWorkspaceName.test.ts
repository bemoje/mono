import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toWorkspaceName } from '../toWorkspaceName'

const workspaces: Workspace[] = [
  { name: '@fix/string', path: '/repo/libs/string', relativePath: 'libs/string', origin: 'libs', packageJson: {} },
]

describe(toWorkspaceName.name, () => {
  it('should name a workspace given by its directory name or its path', () => {
    expect(toWorkspaceName('string', workspaces)).toBe('@fix/string')
    expect(toWorkspaceName('libs/string/', workspaces)).toBe('@fix/string')
  })

  it('should return anything else as it is', () => {
    expect(toWorkspaceName('@fix/st*', workspaces)).toBe('@fix/st*')
  })
})
