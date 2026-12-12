// @reads **/package.json

import type { DependencyGraph } from '../types/DependencyGraph'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createDependencyGraph } from '../createDependencyGraph'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { createPlatformFixtureRepo } from '../internal/createPlatformFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getWorkspaceSrcDirpaths } from '../getWorkspaceSrcDirpaths'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(createDependencyGraph.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let graph: DependencyGraph

  beforeAll(async () => {
    fixture = createFixtureRepo()
    graph = await createDependencyGraph({ root: fixture.root })
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  const dependenciesOf = (path: string) => {
    return graph.modules.get(path)!.dependencies.map(({ specifier, resolved, kind, name }) => {
      return {
        specifier,
        resolved,
        kind,
        name,
      }
    })
  }

  it('should hold the repo root and its workspaces', () => {
    expect(graph.root).toBe(fixture.root)
    expect(
      graph.workspaces.map((ws) => {
        return ws.name
      })
    ).toEqual(['app', '@fix/a', '@fix/b'])
  })

  it('should have a module for every source file of the workspaces, and nothing else', () => {
    expect([...graph.modules.keys()].sort()).toEqual([
      'apps/app/src/main.ts',
      'libs/a/src/index.ts',
      'libs/a/src/nested/self.ts',
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
      'libs/b/src/bee.ts',
      'libs/b/src/index.ts',
    ])
  })

  it('should tell which workspace a module belongs to', () => {
    expect(graph.modules.get('libs/a/src/one.ts')?.workspace?.name).toBe('@fix/a')
    expect(graph.modules.get('apps/app/src/main.ts')?.workspace?.name).toBe('app')
  })

  it('should classify builtin, external and local dependencies', () => {
    expect(dependenciesOf('libs/a/src/one.ts')).toEqual(
      expect.arrayContaining([
        { specifier: './two', resolved: 'libs/a/src/two.ts', kind: 'local', name: undefined },
        {
          specifier: 'ext-one',
          resolved: expect.stringContaining('node_modules/ext-one/'),
          kind: 'external',
          name: 'ext-one',
        },
        // dependency-cruiser drops the 'node:' prefix.
        { specifier: 'fs', resolved: 'fs', kind: 'builtin', name: 'fs' },
      ])
    )
    expect(dependenciesOf('libs/a/src/one.ts')).toHaveLength(3)
  })

  it('should resolve tsconfig paths to other workspaces and package exports to packages', () => {
    expect(dependenciesOf('libs/a/src/two.ts')).toEqual(
      expect.arrayContaining([
        { specifier: '@fix/b', resolved: 'libs/b/src/index.ts', kind: 'workspace', name: '@fix/b' },
        {
          specifier: '@scope/pkg/sub',
          resolved: expect.stringContaining('node_modules/@scope/pkg/sub'),
          kind: 'external',
          name: '@scope/pkg',
        },
      ])
    )
  })

  it('should mark type-only imports', () => {
    const dependencies = graph.modules.get('libs/a/src/two.ts')!.dependencies
    expect(
      dependencies.find((dep) => {
        return dep.specifier === '@fix/b'
      })?.typeOnly
    ).toBe(true)
    expect(
      dependencies.find((dep) => {
        return dep.specifier === '@scope/pkg/sub'
      })?.typeOnly
    ).toBe(false)
  })

  it('should treat an import of the own workspace by package name as local', () => {
    expect(dependenciesOf('libs/a/src/nested/self.ts')).toEqual([
      { specifier: '@fix/a', resolved: 'libs/a/src/index.ts', kind: 'local', name: undefined },
    ])
  })

  it('should keep imports that cannot be resolved', () => {
    expect(dependenciesOf('apps/app/src/main.ts')).toEqual(
      expect.arrayContaining([
        { specifier: '@fix/a', resolved: 'libs/a/src/index.ts', kind: 'workspace', name: '@fix/a' },
        { specifier: './missing', resolved: './missing', kind: 'unresolved', name: undefined },
      ])
    )
  })

  it('should include test files only when asked to', async () => {
    expect(graph.modules.has('libs/a/src/one.test.ts')).toBe(false)

    const withTests = await createDependencyGraph({ root: fixture.root, includeTests: true })
    expect(
      withTests.modules.get('libs/a/src/one.test.ts')?.dependencies.map((dep) => {
        return dep.name ?? dep.resolved
      })
    ).toEqual(expect.arrayContaining(['libs/a/src/one.ts', 'ext-two']))
    expect(withTests.modules.has('libs/a/src/thing.example.ts')).toBe(false)
  })

  it('should include a config file of code only when asked to, with its imports: of a workspace by its subpath, and of a file by its extension', async () => {
    const write = (file: string, code: string) => {
      return fs.outputFileSync(upath.join(fixture.root, file), code)
    }
    write(
      'lint.config.ts',
      "import { one } from '@fix/a'\nimport repo from './repo.config.ts'\nexport default [one, repo]\n"
    )
    write('repo.config.ts', 'export default {}\n')
    try {
      const entries = [...getWorkspaceSrcDirpaths(graph.workspaces), 'lint.config.ts']
      const without = await createDependencyGraph({ root: fixture.root, entries })
      expect(without.modules.has('lint.config.ts')).toBe(false)
      const withConfigs = await createDependencyGraph({ root: fixture.root, entries, includeConfigs: true })
      expect(withConfigs.modules.get('lint.config.ts')?.dependencies).toHaveLength(2)
      expect(withConfigs.modules.get('lint.config.ts')?.dependencies).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ specifier: '@fix/a', resolved: 'libs/a/src/index.ts', kind: 'workspace' }),
          expect.objectContaining({ specifier: './repo.config.ts', resolved: 'repo.config.ts', kind: 'local' }),
        ])
      )
      expect(withConfigs.modules.has('repo.config.ts')).toBe(true)
    } finally {
      fs.removeSync(upath.join(fixture.root, 'lint.config.ts'))
      fs.removeSync(upath.join(fixture.root, 'repo.config.ts'))
    }
  })

  it('should start from the given entries and follow their imports into other workspaces', async () => {
    const fromEntry = await createDependencyGraph({
      root: fixture.root,
      entries: [upath.join(fixture.root, 'libs/a/src/one.ts')],
    })
    expect([...fromEntry.modules.keys()].sort()).toEqual([
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
      'libs/b/src/bee.ts',
      'libs/b/src/index.ts',
    ])

    const fromRelativeEntry = await createDependencyGraph({ root: fixture.root, entries: ['libs/b/src/index.ts'] })
    expect([...fromRelativeEntry.modules.keys()].sort()).toEqual(['libs/b/src/bee.ts', 'libs/b/src/index.ts'])
  })

  it('should return an empty graph when there is nothing to analyze', async () => {
    const empty = await createDependencyGraph({ root: fixture.root, entries: [] })
    expect(empty.modules.size).toBe(0)
  })

  it('should default to the repo that contains the current working directory', async () => {
    const ofThisRepo = await createDependencyGraph({ entries: [] })
    expect(ofThisRepo.root).toBe(getRepoRootDirpath())
    expect(
      ofThisRepo.workspaces.map((ws) => {
        return ws.name
      })
    ).toContain('@bemoje/monorepo')
  })

  it('should analyze a repo that has no tsconfig.json, without its paths', async () => {
    const other = createFixtureRepo()
    try {
      fs.removeSync(upath.join(other.root, 'tsconfig.json'))
      const withoutPaths = await createDependencyGraph({ root: other.root })
      expect(
        withoutPaths.modules.get('libs/a/src/two.ts')?.dependencies.map(({ specifier, kind }) => {
          return { specifier, kind }
        })
      ).toEqual(
        expect.arrayContaining([
          // Only the paths of the tsconfig resolve it to the other workspace.
          { specifier: '@fix/b', kind: 'unresolved' },
          { specifier: '@scope/pkg/sub', kind: 'external' },
        ])
      )
    } finally {
      other.cleanup()
    }
  })

  describe('followPackages and resolveFor', () => {
    let platform: ReturnType<typeof createPlatformFixtureRepo>
    beforeAll(() => {
      platform = createPlatformFixtureRepo()
    })
    afterAll(() => {
      return platform.cleanup()
    })

    const resolvedOf = (of: DependencyGraph, path: string) => {
      return Object.fromEntries(
        of.modules.get(path)!.dependencies.map((dep) => {
          return [dep.specifier, dep.resolved]
        })
      )
    }

    it('should leave the files of packages out, and resolve for node, by default', async () => {
      const ofNode = await createDependencyGraph({ root: platform.root, entries: ['libs/clean/src'] })
      expect(
        [...ofNode.modules.keys()].filter((path) => {
          return path.includes('node_modules')
        })
      ).toEqual([])
      expect(resolvedOf(ofNode, 'libs/clean/src/clean.ts')).toMatchObject({
        'main-pkg': 'node_modules/main-pkg/node.js',
        'alias-pkg': 'node_modules/alias-pkg/node.js',
      })
    })

    it('should follow imports into packages, whose files are modules without a workspace', async () => {
      const followed = await createDependencyGraph({
        root: platform.root,
        entries: ['libs/pkg/src'],
        followPackages: true,
      })
      const inner = followed.modules.get('node_modules/deep-pkg/inner.js')!
      expect(inner.workspace).toBeUndefined()
      expect(
        inner.dependencies
          .map(({ kind, name }) => {
            return `${kind} ${name}`
          })
          .sort()
      ).toEqual(['builtin os', 'builtin path', 'external dep-of-deep'])
      expect(
        followed.modules.get('node_modules/dep-of-deep/index.js')?.dependencies.map((dep) => {
          return dep.name
        })
      ).toEqual(expect.arrayContaining(['events', 'deep-pkg']))
      // A repo file is a module of its workspace as before
      expect(followed.modules.get('libs/pkg/src/pkg.ts')?.workspace?.name).toBe('@fix/pkg')
    })

    it('should resolve as a browser bundler does: browser condition, browser main field and its aliases', async () => {
      const forBrowser = await createDependencyGraph({
        root: platform.root,
        entries: ['libs/clean/src'],
        resolveFor: 'browser',
      })
      expect(resolvedOf(forBrowser, 'libs/clean/src/clean.ts')).toEqual({
        '@fix/leaf': 'libs/leaf/src/index.ts',
        'types-only': 'types-only',
        'alias-pkg': 'node_modules/alias-pkg/browser.js',
        'cond-pkg': 'node_modules/cond-pkg/browser.js',
        'main-pkg': 'node_modules/main-pkg/browser.js',
      })
    })
  })

  it('should throw if dependency-cruiser returns its result as text', async () => {
    vi.doMock('dependency-cruiser', async (importOriginal) => {
      return {
        ...(await importOriginal<typeof import('dependency-cruiser')>()),
        cruise: async () => {
          return { output: 'text', exitCode: 0 }
        },
      }
    })
    try {
      await expect(createDependencyGraph({ root: fixture.root })).rejects.toThrow(
        'Expected dependency-cruiser to return its result as an object.'
      )
    } finally {
      vi.doUnmock('dependency-cruiser')
    }
  })
})
