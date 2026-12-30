import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedDependencyRange } from '../../../src/lib/build/getPublishedDependencyRange'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([
  createTestWorkspace('@fix/b', 'libs/b', { version: '2.3.4' }),
  createTestWorkspace('app', 'apps/app'),
])

describe(getPublishedDependencyRange.name, () => {
  it('should give the range a workspace: range stands for, as yarn publishes it', () => {
    expect(getPublishedDependencyRange('@fix/b', 'workspace:^')).toBe('^2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:~')).toBe('~2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:*')).toBe('2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:^2.0.0')).toBe('^2.0.0')
  })

  it('should give any other range as it is', () => {
    expect(getPublishedDependencyRange('ext-one', '^1.0.0')).toBe('^1.0.0')
  })

  it('should throw for a workspace: range of a name that no workspace with a version has', () => {
    expect(() => {
      return getPublishedDependencyRange('@fix/c', 'workspace:^')
    }).toThrow('@fix/c has the range workspace:^, but no workspace with a version has that name')
    expect(() => {
      return getPublishedDependencyRange('app', 'workspace:^')
    }).toThrow('no workspace')
  })
})
