import type { LibPublishedPackageJson } from '../../../src/lib/build/LibPublishedPackageJson'
import type { PackageJson } from 'type-fest'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { createLibPublishedPackageJson } from '../../../src/lib/build/createLibPublishedPackageJson'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

const workspace = (path: string, packageJson: PackageJson): Workspace => {
  return new Workspace({ path, root: '/repo', packageJson })
}

const root: PackageJson = {
  name: 'root',
  dependencies: { 'root-dep': '^1.0.0' },
  devDependencies: { '@types/root-dep': '^1.1.0', '@types/@scope__pkg': '^9.0.0' },
  repository: { type: 'git', url: 'git+https://example.com/repo.git' },
  author: { name: 'Someone' },
  license: 'MIT',
  engines: { node: '>=24', npm: '>=10' },
}
const b = workspace('libs/b', { name: '@fix/b', version: '2.3.4', devkit: { platform: 'node' } })
const a = workspace('libs/a', {
  name: '@fix/a',
  version: '1.0.0',
  description: 'A lib.',
  devkit: { platform: 'node' },
  sideEffects: false,
  keywords: ['a'],
  private: true,
  scripts: { build: 'build it' },
  publishConfig: { access: 'public' },
  dependencies: { '@fix/b': 'workspace:^', 'ext-one': '^1.0.0', '@scope/pkg': '^3.0.0' },
  devDependencies: { '@types/ext-one': '^1.2.0', '@types/scope__pkg': '^3.1.0', 'tsup': '^8.0.0' },
  peerDependencies: { eslint: '>=9' },
  peerDependenciesMeta: { eslint: { optional: true } },
  exports: { './fnOne': './src/fnOne.ts', '.': './src/index.ts', './Thing': './src/types/Thing.ts' },
})

vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([a, b])

describe(createLibPublishedPackageJson.name, () => {
  it('should write the published package.json from the lib and the root', () => {
    const { packageJson, unlisted } = createLibPublishedPackageJson({
      workspace: a,
      rootPackageJson: root,
      imported: ['@fix/b', 'ext-one', 'root-dep', 'eslint'],
    })
    expect(unlisted).toEqual([])
    expect(packageJson).toEqual({
      name: '@fix/a',
      version: '1.0.0',
      description: 'A lib.',
      type: 'module',
      sideEffects: false,
      publishConfig: { access: 'public' },
      dependencies: {
        '@fix/b': '^2.3.4',
        'ext-one': '^1.0.0',
        '@scope/pkg': '^3.0.0',
        'root-dep': '^1.0.0',
        '@types/ext-one': '^1.2.0',
        '@types/scope__pkg': '^3.1.0',
        '@types/root-dep': '^1.1.0',
      },
      peerDependencies: { eslint: '>=9' },
      peerDependenciesMeta: { eslint: { optional: true } },
      keywords: ['a'],
      engines: { node: '>=24' },
      main: './lib/index.js',
      types: './lib/index.d.ts',
      files: ['./lib'],
      // `default`, not `import`: on node 22.12 and later, require() loads an ES module through it
      exports: {
        '.': { types: './lib/index.d.ts', default: './lib/index.js' },
        './fnOne': { types: './lib/fnOne.d.ts', default: './lib/fnOne.js' },
        './Thing': { types: './lib/types/Thing.d.ts', default: './lib/types/Thing.js' },
      },
      repository: { type: 'git', url: 'git+https://example.com/repo.git', directory: 'libs/a' },
      author: { name: 'Someone' },
      license: 'MIT',
    })
  })

  it('should declare no engines when the root declares no node range', () => {
    const { packageJson } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: { name: 'root', engines: { npm: '>=10' } },
      imported: [],
    })
    expect(packageJson).not.toHaveProperty('engines')
  })

  it('should declare no engines for a lib of platform neutral, though the root declares a node range', () => {
    const lib = workspace('libs/n', { name: '@fix/n', version: '1.0.0', devkit: { platform: 'neutral' } })
    const { packageJson } = createLibPublishedPackageJson({ workspace: lib, rootPackageJson: root, imported: [] })
    expect(packageJson).not.toHaveProperty('engines')
  })

  it('should export the subpaths that the lib exports, each its own file, and no other, the package itself first', () => {
    const { packageJson } = createLibPublishedPackageJson({
      workspace: a,
      rootPackageJson: root,
      imported: [],
    })
    expect(Object.keys(packageJson.exports as object)).toEqual(['.', './fnOne', './Thing'])
    expect(packageJson.exports).not.toHaveProperty('./*')
  })

  it('should export the package itself when the lib declares no exports', () => {
    const { packageJson } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: root,
      imported: [],
    })
    expect(packageJson.exports).toEqual({ '.': { types: './lib/index.d.ts', default: './lib/index.js' } })
  })

  it('should name what the built files import and nothing lists, also a lib of the repo', () => {
    const { packageJson, unlisted } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: { name: 'root' },
      imported: ['@fix/a', 'not-listed'],
    })
    expect(unlisted).toEqual(['@fix/a', 'not-listed'])
    expect(packageJson.dependencies).toEqual({})
    expect(packageJson).not.toHaveProperty('peerDependencies')
    expect(packageJson).not.toHaveProperty('peerDependenciesMeta')
  })

  it('should name an import of a package that is only a property of every object', () => {
    const { unlisted, packageJson } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: { name: 'root', dependencies: {} },
      imported: ['constructor'],
    })
    expect(unlisted).toEqual(['constructor'])
    expect(packageJson.dependencies).toEqual({})
  })

  it('should name the built file of each side-effect entry in sideEffects', () => {
    const lib = workspace('libs/c', {
      name: '@fix/c',
      version: '1.0.0',
      sideEffects: ['./src/internal/enable.ts'],
      exports: { '.': './src/index.ts', './fn': './src/fn.ts', './enable': './src/internal/enable.ts' },
    })
    const { packageJson } = createLibPublishedPackageJson({ workspace: lib, rootPackageJson: root, imported: [] })
    expect(packageJson).toMatchObject({
      sideEffects: ['./lib/enable.js'],
      exports: {
        '.': { types: './lib/index.d.ts', default: './lib/index.js' },
        './fn': { types: './lib/fn.d.ts', default: './lib/fn.js' },
        './enable': { types: './lib/enable.d.ts', default: './lib/enable.js' },
      },
    })
  })

  it('should be typed as the package.json and the packages that nothing lists', () => {
    expectTypeOf(createLibPublishedPackageJson).returns.toEqualTypeOf<LibPublishedPackageJson>()
    expectTypeOf<LibPublishedPackageJson['unlisted']>().toEqualTypeOf<string[]>()
  })
})
