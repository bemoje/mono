import type { Workspace } from '../workspace/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getMissingDependencyCommands } from './getMissingDependencyCommands'
import { it } from 'vitest'

const workspace = (name: string, relativePath: string, packageJson: object = {}): Workspace => ({
  name,
  path: `/repo/${relativePath}`,
  relativePath,
  origin: relativePath.split('/')[0],
  packageJson: { name, ...packageJson } as Workspace['packageJson'],
})

describe(getMissingDependencyCommands.name, () => {
  it('should add a lib of the repo to the dependencies of a lib, and a package with its installed version', () => {
    const lib = workspace('@fix/a', 'libs/a', {
      dependencies: { listed: '^1.0.0' },
      devDependencies: { dev: '*' },
    })
    expect(
      getMissingDependencyCommands(lib, {
        internal: ['@fix/b/sub', '@fix/b'],
        external: {
          'ext-one': '^1.0.0',
          'listed': '^1.0.0',
          'dev': '^2.0.0',
          '@types/x': '^3.0.0',
          'type-fest': '^6.0.0',
        },
      })
    ).toEqual([
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
      'yarn workspace @fix/a add @types/x@^3.0.0 -D',
      'yarn workspace @fix/a add type-fest@^6.0.0 -D',
    ])
  })

  it('should move a lib of the repo that a lib lists as a devDependency to its dependencies', () => {
    const lib = workspace('@fix/a', 'libs/a', { devDependencies: { '@fix/b': 'workspace:^' } })
    expect(getMissingDependencyCommands(lib, { internal: ['@fix/b'], external: {} })).toEqual([
      'yarn workspace @fix/a remove @fix/b',
      'yarn workspace @fix/a add @fix/b@workspace:^',
    ])
    const listed = workspace('@fix/a', 'libs/a', { dependencies: { '@fix/b': 'workspace:^' } })
    expect(getMissingDependencyCommands(listed, { internal: ['@fix/b'], external: {} })).toEqual([])
  })

  it('should name a workspace without a scope that is imported by a subpath by its package name', () => {
    const app = workspace('app', 'apps/app')
    expect(getMissingDependencyCommands(app, { internal: ['plain/sub', 'plain'], external: {} })).toEqual([
      'yarn workspace app add plain -D',
    ])
  })

  it('should add a lib of the repo to the devDependencies of an app, which bundles it, unless it lists it', () => {
    const app = workspace('app', 'apps/app', { devDependencies: { '@fix/c': 'workspace:^' } })
    expect(getMissingDependencyCommands(app, { internal: ['@fix/b', '@fix/c'], external: {} })).toEqual([
      'yarn workspace app add @fix/b -D',
    ])
  })
})
