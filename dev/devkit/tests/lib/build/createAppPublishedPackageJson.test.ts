import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { createAppPublishedPackageJson } from '../../../src/lib/build/createAppPublishedPackageJson'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

const lib = createTestWorkspace('@fix/a', 'libs/a')
const app = new Workspace({
  path: 'apps/app',
  root: '/repo',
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
})
const root = {
  repository: { type: 'git', url: 'git+https://example.com/repo.git' },
  author: { name: 'Someone' },
  license: 'MIT',
}

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(createAppPublishedPackageJson.name, () => {
  it("should publish the app's package.json with a bin, the bundle files and the external dependencies", () => {
    vi.mocked(getWorkspaces).mockReturnValue([lib, app])
    const published = createAppPublishedPackageJson({
      workspace: app,
      rootPackageJson: root,
      external: ['ext-one'],
      files: ['app.cjs', 'app.cjs.map', 'app.mjs', 'schema.json'],
    })
    expect(JSON.parse(JSON.stringify(published))).toEqual({
      name: '@fix/app',
      version: '1.2.3',
      description: 'An app.',
      type: 'module',
      preferGlobal: true,
      bin: { app: 'app.mjs' },
      main: './app.cjs',
      module: './app.mjs',
      files: ['app.cjs', 'app.cjs.map', 'app.mjs', 'schema.json'],
      license: 'MIT',
      author: { name: 'Someone' },
      repository: { type: 'git', url: 'git+https://example.com/repo.git', directory: 'apps/app' },
      dependencies: { 'ext-one': '^1.0.0' },
      peerDependencies: { peer: '*' },
    })
  })

  it('should publish a bin for each alias, all pointing to the same file', () => {
    vi.mocked(getWorkspaces).mockReturnValue([lib, app])
    const published = createAppPublishedPackageJson({
      workspace: app,
      rootPackageJson: root,
      external: [],
      files: [],
      binAliases: ['sn', 'snip'],
    })
    expect(published.bin).toEqual({ app: 'app.mjs', sn: 'app.mjs', snip: 'app.mjs' })
  })

  it('should name each file as a literal, where npm would read a name as a pattern', () => {
    vi.mocked(getWorkspaces).mockReturnValue([])
    const files = ['!a.json', 'b/[c].png', '{d,e}?.json', '+(f).json', '#g!.json']
    const published = createAppPublishedPackageJson({ workspace: app, rootPackageJson: {}, external: [], files })
    expect(published.files).toEqual([
      String.raw`\!a.json`,
      String.raw`b/\[c\].png`,
      String.raw`\{d,e\}\?.json`,
      String.raw`+\(f\).json`,
      '#g!.json',
    ])
  })

  it('should publish the peer dependencies as they are when none is a workspace', () => {
    vi.mocked(getWorkspaces).mockReturnValue([])
    const published = createAppPublishedPackageJson({
      workspace: app,
      rootPackageJson: {},
      external: [],
      files: [],
    })
    expect(published.peerDependencies).toEqual({ '@fix/a': '*', 'peer': '*' })
  })
})
