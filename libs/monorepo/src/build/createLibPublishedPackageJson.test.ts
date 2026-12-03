import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '../workspace/Workspace'
import { createLibPublishedPackageJson } from './createLibPublishedPackageJson'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const workspace = (relativePath: string, packageJson: PackageJson): Workspace => {
  return {
    name: packageJson.name!,
    path: `/repo/${relativePath}`,
    relativePath,
    origin: 'libs',
    packageJson,
  }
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
const b = workspace('libs/b', { name: '@fix/b', version: '2.3.4' })
const a = workspace('libs/a', {
  name: '@fix/a',
  version: '1.0.0',
  description: 'A lib.',
  sideEffects: false,
  keywords: ['a'],
  private: true,
  scripts: { build: 'build it' },
  publishConfig: { access: 'public' },
  dependencies: { '@fix/b': 'workspace:^', 'ext-one': '^1.0.0', '@scope/pkg': '^3.0.0' },
  devDependencies: { '@types/ext-one': '^1.2.0', '@types/scope__pkg': '^3.1.0', 'tsup': '^8.0.0' },
  peerDependencies: { eslint: '>=9' },
  peerDependenciesMeta: { eslint: { optional: true } },
  exports: { './fnOne': './src/fnOne.ts', '.': './src/index.ts', './Thing': './src/lib/Thing.ts' },
})

describe(createLibPublishedPackageJson.name, () => {
  it('should write the published package.json from the lib and the root', () => {
    const { packageJson, unlisted } = createLibPublishedPackageJson({
      workspace: a,
      rootPackageJson: root,
      workspaces: [a, b],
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
      files: ['./lib/index.js', './lib/index.d.ts', './lib/index.js.map'],
      // `default`, not `import`: on node 22.12 and later, require() loads an ES module through it
      exports: {
        '.': { types: './lib/index.d.ts', default: './lib/index.js' },
        './fnOne': { types: './lib/index.d.ts', default: './lib/index.js' },
        './Thing': { types: './lib/index.d.ts', default: './lib/index.js' },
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
      workspaces: [a, b],
      imported: [],
    })
    expect(packageJson).not.toHaveProperty('engines')
  })

  it('should export the subpaths that the lib exports and no other, the package itself first', () => {
    const { packageJson } = createLibPublishedPackageJson({
      workspace: a,
      rootPackageJson: root,
      workspaces: [a, b],
      imported: [],
    })
    expect(Object.keys(packageJson.exports as object)).toEqual(['.', './fnOne', './Thing'])
    expect(packageJson.exports).not.toHaveProperty('./*')
  })

  it('should export the package itself when the lib declares no exports', () => {
    const { packageJson } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: root,
      workspaces: [a, b],
      imported: [],
    })
    expect(packageJson.exports).toEqual({ '.': { types: './lib/index.d.ts', default: './lib/index.js' } })
  })

  it('should name what the built files import and nothing lists, also a lib of the repo', () => {
    const { packageJson, unlisted } = createLibPublishedPackageJson({
      workspace: b,
      rootPackageJson: { name: 'root' },
      workspaces: [a, b],
      imported: ['@fix/a', 'not-listed'],
    })
    expect(unlisted).toEqual(['@fix/a', 'not-listed'])
    expect(packageJson.dependencies).toEqual({})
    expect(packageJson).not.toHaveProperty('peerDependencies')
    expect(packageJson).not.toHaveProperty('peerDependenciesMeta')
  })
})
