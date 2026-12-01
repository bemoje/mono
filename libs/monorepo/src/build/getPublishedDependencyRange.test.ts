import type { Workspace } from '../workspace/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedDependencyRange } from './getPublishedDependencyRange'
import { it } from 'vitest'

const workspaces: Workspace[] = [
  {
    name: '@fix/b',
    path: '/repo/libs/b',
    relativePath: 'libs/b',
    origin: 'libs',
    packageJson: { version: '2.3.4' },
  },
  { name: 'app', path: '/repo/apps/app', relativePath: 'apps/app', origin: 'apps', packageJson: {} },
]

describe(getPublishedDependencyRange.name, () => {
  it('should give the range a workspace: range stands for, as yarn publishes it', () => {
    expect(getPublishedDependencyRange('@fix/b', 'workspace:^', workspaces)).toBe('^2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:~', workspaces)).toBe('~2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:*', workspaces)).toBe('2.3.4')
    expect(getPublishedDependencyRange('@fix/b', 'workspace:^2.0.0', workspaces)).toBe('^2.0.0')
  })

  it('should give any other range as it is', () => {
    expect(getPublishedDependencyRange('ext-one', '^1.0.0', workspaces)).toBe('^1.0.0')
  })

  it('should throw for a workspace: range of a name that no workspace with a version has', () => {
    expect(() => getPublishedDependencyRange('@fix/c', 'workspace:^', workspaces)).toThrow(
      '@fix/c has the range workspace:^, but no workspace with a version has that name'
    )
    expect(() => getPublishedDependencyRange('app', 'workspace:^', workspaces)).toThrow('no workspace')
  })
})
