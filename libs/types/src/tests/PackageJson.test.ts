import type { PackageJson } from '../types/PackageJson'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('PackageJson', () => {
  it('compile-time type assertions', () => {
    // Both forms of 'workspaces': the list of patterns, and the object that yarn 1 also allows
    const _list: PackageJson = { name: 'root', workspaces: ['libs/*', 'apps/*'] }
    const _object: PackageJson = { name: 'root', workspaces: { packages: ['libs/*'], nohoist: ['**/react'] } }

    // What the package.json files of a published package hold
    const _published: PackageJson = {
      name: '@scope/lib',
      version: '1.0.0',
      type: 'module',
      sideEffects: false,
      files: ['./lib/index.js'],
      exports: { '.': { import: { types: './lib/index.d.ts', default: './lib/index.js' } } },
      repository: { type: 'git', url: 'git+https://example.com/repo.git', directory: 'libs/lib' },
      author: { name: 'Someone', email: 'someone@example.com' },
      engines: { node: '>=22' },
      dependencies: { upath: '^3.0.0' },
      peerDependencies: { typescript: '>=5' },
      peerDependenciesMeta: { typescript: { optional: true } },
      publishConfig: { access: 'public' },
    }

    // A key that no tool knows holds any JSON
    const _custom: PackageJson = { 'name': 'app', 'my-tool': { enabled: true } }

    // @ts-expect-error - a name is a string
    const _fail1: PackageJson = { name: 1 }

    // @ts-expect-error - a pattern is a string
    const _fail2: PackageJson = { workspaces: [1] }

    expect([_list, _object, _published, _custom, _fail1, _fail2]).toHaveLength(6)
  })
})
