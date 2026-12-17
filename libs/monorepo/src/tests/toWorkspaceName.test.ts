import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import { toWorkspaceName } from '../toWorkspaceName'
import { vi } from 'vitest'

vi.mock('../getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([createTestWorkspace('@fix/string', 'libs/string')])

describe(toWorkspaceName.name, () => {
  it('should name a workspace given by its directory name or its path', () => {
    expect(toWorkspaceName('string')).toBe('@fix/string')
    expect(toWorkspaceName('libs/string/')).toBe('@fix/string')
  })

  it('should return anything else as it is', () => {
    expect(toWorkspaceName('@fix/st*')).toBe('@fix/st*')
  })
})
