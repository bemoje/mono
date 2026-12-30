import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getMissingDependencyCommands } from '../../../src/lib/dependencies/getMissingDependencyCommands'
import { it } from 'vitest'
import { PACKAGE_MANAGERS } from '../../../src/repo/packages/PACKAGE_MANAGERS'

const workspace = createTestWorkspace

const yarn = PACKAGE_MANAGERS.yarn
const typedOf = (...args: Parameters<typeof getMissingDependencyCommands>) => {
  return getMissingDependencyCommands(...args).map(({ typed }) => {
    return typed
  })
}

describe(getMissingDependencyCommands.name, () => {
  it('should add a lib of the repo to the dependencies of a lib, and a package with its installed version', () => {
    const lib = workspace('@fix/a', 'libs/a', {
      dependencies: { listed: '^1.0.0' },
      devDependencies: { dev: '*' },
    })
    expect(
      typedOf(
        lib,
        {
          internal: ['@fix/b/sub', '@fix/b'],
          external: {
            'ext-one': '^1.0.0',
            'listed': '^1.0.0',
            'dev': '^2.0.0',
            '@types/x': '^3.0.0',
            'shapes': '^6.0.0',
          },
          typeOnly: ['shapes'],
        },
        yarn
      )
    ).toEqual([
      'yarn workspace @fix/a add @fix/b@workspace:^',
      'yarn workspace @fix/a add ext-one@^1.0.0',
      'yarn workspace @fix/a add @types/x@^3.0.0 -D',
      'yarn workspace @fix/a add shapes@^6.0.0 -D',
    ])
  })

  it('should add a package that is only a property of every object', () => {
    const lib = workspace('@fix/a', 'libs/a', { dependencies: {}, devDependencies: {} })
    expect(typedOf(lib, { internal: [], external: { constructor: '^1.0.0' } }, yarn)).toEqual([
      'yarn workspace @fix/a add constructor@^1.0.0',
    ])
  })

  it('should not add a workspace to itself when it imports itself by its name', () => {
    const lib = workspace('@fix/a', 'libs/a')
    expect(typedOf(lib, { internal: ['@fix/a', '@fix/a/sub'], external: {} }, yarn)).toEqual([])
  })

  it('should decide a devDependency by how the package is imported, and not by its name', () => {
    const lib = workspace('@fix/a', 'libs/a')
    expect(typedOf(lib, { internal: [], external: { 'type-fest': '^6.0.0' }, typeOnly: [] }, yarn)).toEqual([
      'yarn workspace @fix/a add type-fest@^6.0.0',
    ])
  })

  it('should move a lib of the repo that a lib lists as a devDependency to its dependencies', () => {
    const lib = workspace('@fix/a', 'libs/a', { devDependencies: { '@fix/b': 'workspace:^' } })
    expect(typedOf(lib, { internal: ['@fix/b'], external: {} }, yarn)).toEqual([
      'yarn workspace @fix/a remove @fix/b',
      'yarn workspace @fix/a add @fix/b@workspace:^',
    ])
    const listed = workspace('@fix/a', 'libs/a', { dependencies: { '@fix/b': 'workspace:^' } })
    expect(typedOf(listed, { internal: ['@fix/b'], external: {} }, yarn)).toEqual([])
  })

  it('should name a workspace without a scope that is imported by a subpath by its package name', () => {
    const app = workspace('app', 'apps/app')
    expect(typedOf(app, { internal: ['plain/sub', 'plain'], external: {} }, yarn)).toEqual([
      'yarn workspace app add plain -D',
    ])
  })

  it('should add a lib of the repo to the devDependencies of an app, which bundles it, unless it lists it', () => {
    const app = workspace('app', 'apps/app', { devDependencies: { '@fix/c': 'workspace:^' } })
    expect(typedOf(app, { internal: ['@fix/b', '@fix/c'], external: {} }, yarn)).toEqual([
      'yarn workspace app add @fix/b -D',
    ])
  })
})
