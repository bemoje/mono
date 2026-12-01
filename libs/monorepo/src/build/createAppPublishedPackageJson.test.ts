import type { Workspace } from '../workspace/Workspace'
import { createAppPublishedPackageJson } from './createAppPublishedPackageJson'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const lib: Workspace = {
  name: '@fix/a',
  path: '/repo/libs/a',
  relativePath: 'libs/a',
  origin: 'libs',
  packageJson: {},
}
const app: Workspace = {
  name: '@fix/app',
  path: '/repo/apps/app',
  relativePath: 'apps/app',
  origin: 'apps',
  packageJson: {
    name: '@fix/app',
    version: '1.2.3',
    description: 'An app.',
    type: 'module',
    preferGlobal: true,
    scripts: { build: 'build it' },
    devkit: { build: { bundleDependencies: true, external: ['ext-one'], copy: ['schema.json'] } },
    dependencies: { 'ext-one': '^1.0.0', 'ext-two': '^2.0.0' },
    devDependencies: { '@fix/a': 'workspace:^' },
    peerDependencies: { '@fix/a': '*', 'peer': '*' },
    peerDependenciesMeta: { '@fix/a': { optional: true } },
    packageManager: 'yarn@4.0.0',
    publishConfig: { access: 'public' },
  },
}
const root = {
  repository: { type: 'git', url: 'git+https://example.com/repo.git' },
  author: { name: 'Someone' },
  license: 'MIT',
}

describe(createAppPublishedPackageJson.name, () => {
  it("should publish the app's package.json with a bin, the bundle files and the external dependencies", () => {
    const published = createAppPublishedPackageJson({
      workspace: app,
      rootPackageJson: root,
      workspaces: [lib, app],
      external: ['ext-one'],
      copy: ['schema.json'],
    })
    expect(JSON.parse(JSON.stringify(published))).toEqual({
      name: '@fix/app',
      version: '1.2.3',
      description: 'An app.',
      type: 'module',
      preferGlobal: true,
      bin: { app: './app.mjs' },
      main: './app.cjs',
      module: './app.mjs',
      files: ['app.mjs', 'app.cjs', 'app.cjs.map', 'schema.json'],
      license: 'MIT',
      author: { name: 'Someone' },
      repository: { type: 'git', url: 'git+https://example.com/repo.git', directory: 'apps/app' },
      dependencies: { 'ext-one': '^1.0.0' },
      peerDependencies: { peer: '*' },
    })
  })

  it('should publish no copied files when there are none', () => {
    const published = createAppPublishedPackageJson({
      workspace: app,
      rootPackageJson: {},
      workspaces: [],
      external: [],
    })
    expect(published.files).toEqual(['app.mjs', 'app.cjs', 'app.cjs.map'])
    expect(published.peerDependencies).toEqual({ '@fix/a': '*', 'peer': '*' })
  })
})
