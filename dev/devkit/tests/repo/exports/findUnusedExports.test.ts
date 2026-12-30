import type { ExportFile } from '../../../src/repo/exports/ExportFile'
import type { UnusedExports } from '../../../src/repo/exports/UnusedExports'
import { createTestGraph } from '../../helpers/createTestGraph'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findUnusedExports } from '../../../src/repo/exports/findUnusedExports'
import { it } from 'vitest'

describe(findUnusedExports.name, () => {
  const libA = createTestWorkspace('@x/a', 'libs/a')
  const libB = createTestWorkspace('@x/b', 'libs/b')
  const app = createTestWorkspace('@x/app', 'apps/app')
  const tool = createTestWorkspace('@x/tool', 'apps/tool')
  const playground = createTestWorkspace('@x/playground', 'dev/playground')
  const workspaces = [libA, libB, app, tool, playground]

  const exportOf = (name: string, kind: ExportFile['kind'] = 'value'): ExportFile => {
    return { name, kind, file: `libs/a/src/${kind === 'type' ? 'types/' : ''}${name}.ts` }
  }
  const names = [
    'nobody',
    'onlyTest',
    'onlyIndex',
    'inside',
    'outside',
    'ofOtherTest',
    'ofOwnExample',
    'ofOtherExample',
    'ofPlayground',
    'byTypeImport',
    'viaIndex',
    'viaNamespace',
    'notNamed',
  ]
  const isTagged = (file: string, tag: string): boolean => {
    return {
      testsFolder: /^(libs|apps)\/[^/]+\/tests\//.test(file),
      example: /\.example\./.test(file) || file.includes('/examples/'),
      benchmark: /\.benchmark\./.test(file),
      temp: /\.temp\./.test(file),
      config: /\.config\./.test(file),
      playground: file.startsWith('dev/playground/'),
      internal: /^libs\/[^/]+\/src\/[^/]+\/./.test(file) && !/\/types\/[^/]+$/.test(file),
    }[tag]!
  }
  const modules: Record<string, string[]> = {
    'libs/a/src/index.ts': names.map((name) => {
      return `libs/a/src/${name}.ts`
    }),
    ...Object.fromEntries(
      names.map((name) => {
        return [`libs/a/src/${name}.ts`, [] as string[]]
      })
    ),
    'libs/a/tests/index.test.ts': ['libs/a/src/index.ts'],
    'libs/a/tests/onlyTest.test.ts': ['libs/a/src/onlyTest.ts'],
    'libs/a/tests/helper.ts': ['libs/a/src/internal/ofHelper.ts'],
    'libs/a/src/inside.user.ts': ['libs/a/src/inside.ts', 'libs/a/src/internal/live.ts'],
    'libs/a/examples/own.ts': ['libs/a/src/ofOwnExample.ts'],
    'libs/b/src/b.example.ts': ['libs/a/src/ofOtherExample.ts'],
    'libs/b/tests/b.test.ts': ['libs/a/src/ofOtherTest.ts'],
    'apps/app/src/main.ts': ['libs/a/src/outside.ts', 'libs/a/src/index.ts'],
    'apps/app/src/types.ts': ['libs/a/src/byTypeImport.ts'],
    'dev/playground/src/p.ts': ['libs/a/src/ofPlayground.ts'],
    'libs/a/src/internal/own.ts': [],
    'libs/a/tests/internal/own.test.ts': ['libs/a/src/internal/own.ts'],
    'libs/a/src/internal/top.ts': ['libs/a/src/internal/leaf.ts'],
    'libs/a/tests/internal/top.test.ts': ['libs/a/src/internal/top.ts'],
    'libs/a/src/internal/leaf.ts': [],
    'libs/a/src/internal/cycle1.ts': ['libs/a/src/internal/cycle2.ts'],
    'libs/a/src/internal/cycle2.ts': ['libs/a/src/internal/cycle1.ts'],
    'libs/a/src/internal/live.ts': [],
    'libs/a/src/internal/enable.ts': [],
    'libs/a/src/internal/named.ts': [],
    'libs/a/src/internal/ofHelper.ts': [],
    'libs/a/src/internal/own.example.ts': [],
    'apps/tool/src/main.ts': ['apps/tool/src/used.ts'],
    'apps/tool/src/used.ts': ['apps/tool/src/chainEnd.ts'],
    'apps/tool/src/chainEnd.ts': [],
    'apps/tool/src/hook.ts': [],
    'apps/tool/src/dead.ts': [],
    'apps/tool/src/deadChain.ts': ['apps/tool/src/deadChainEnd.ts'],
    'apps/tool/src/deadChainEnd.ts': [],
    'apps/tool/src/onlyTest.ts': [],
    'apps/tool/tests/onlyTest.test.ts': ['apps/tool/src/onlyTest.ts'],
    'apps/tool/tests/deadChain.test.ts': ['apps/tool/src/deadChain.ts'],
    'apps/tool/src/ofExample.ts': [],
    'apps/tool/src/ofExample.example.ts': ['apps/tool/src/ofExample.ts'],
    'apps/tool/tests/helper.ts': [],
    'apps/tool/src/ofPlayground.ts': [],
    'dev/playground/src/q.ts': ['apps/tool/src/ofPlayground.ts'],
    'libs/b/tests/uses-tool.test.ts': [],
  }
  const graph = createTestGraph(workspaces, modules)
  // A type-only import is the same edge of the graph, as dependency-cruiser keeps it
  for (const dependency of graph.modules.get('apps/app/src/types.ts')!.dependencies) {
    dependency.typeOnly = true
  }
  // The names that a file takes of the index of the lib
  const takes: Record<string, readonly string[] | undefined> = { 'apps/app/src/main.ts': ['viaIndex'] }
  const run = (override: Partial<Parameters<typeof findUnusedExports>[0]> = {}): UnusedExports => {
    const [result] = findUnusedExports({
      graph,
      workspaces: [
        {
          workspace: libA,
          exports: names.map((name) => {
            return exportOf(name)
          }),
          entries: ['libs/a/src/internal/enable.ts'],
        },
      ],
      importedNames: (file) => {
        return takes[file]
      },
      isTagged,
      isNamedByPath: (file) => {
        return file === 'libs/a/src/internal/named.ts'
      },
      ...override,
    })
    return result
  }
  const unusedNames = (result: UnusedExports) => {
    return result.unused.map(({ name }) => {
      return name
    })
  }

  it('should report an export that nothing imports, and one that only its own test, example or the index imports', () => {
    const unused = unusedNames(run())
    expect(unused).toEqual(expect.arrayContaining(['nobody', 'onlyTest', 'onlyIndex', 'ofOwnExample']))
  })

  it('should not count the playground', () => {
    expect(unusedNames(run())).toContain('ofPlayground')
  })

  it('should count a test or an example of another workspace, a type-only import and an import of another workspace', () => {
    const unused = unusedNames(run())
    for (const name of ['ofOtherTest', 'ofOtherExample', 'byTypeImport', 'outside']) {
      expect(unused).not.toContain(name)
    }
  })

  it('should not report an export that only another file of its own lib imports', () => {
    expect(unusedNames(run())).not.toContain('inside')
  })

  it('should count an export that only a dead internal file of its own lib imports as used, and report that file', () => {
    const user = 'libs/a/src/internal/deadUser.ts'
    const withUser = createTestGraph(workspaces, { ...modules, [user]: ['libs/a/src/nobody.ts'] })
    const result = run({ graph: withUser })
    expect(unusedNames(result)).not.toContain('nobody')
    expect(result.deadFiles).toContain(user)
  })

  it('should count the names that a file takes of the index, and all of them for a namespace or a dynamic import', () => {
    const unused = unusedNames(run())
    expect(unused).not.toContain('viaIndex')
    expect(unused).toContain('notNamed')
    takes['apps/app/src/main.ts'] = undefined
    expect(unusedNames(run())).not.toContain('notNamed')
    takes['apps/app/src/main.ts'] = ['viaIndex']
  })

  it('should count the exports of each lib and keep the other libs of the graph as users', () => {
    const result = run()
    expect(result.exportCount).toBe(names.length)
    expect(result.workspace).toBe(libA)
  })

  it('should report an internal file that only its own tests import, a chain of two, a cycle and what only the test support uses, whole', () => {
    expect(run().deadFiles).toEqual([
      'libs/a/src/internal/cycle1.ts',
      'libs/a/src/internal/cycle2.ts',
      'libs/a/src/internal/leaf.ts',
      'libs/a/src/internal/ofHelper.ts',
      'libs/a/src/internal/own.ts',
      'libs/a/src/internal/top.ts',
    ])
  })

  it('should not report an internal file that a file of the lib uses, an entry or a file named by path', () => {
    const dead = run().deadFiles
    for (const file of ['live', 'enable', 'named']) {
      expect(dead).not.toContain(`libs/a/src/internal/${file}.ts`)
    }
  })

  it('should not report a file of the test support itself', () => {
    expect(run().deadFiles).not.toContain('libs/a/tests/helper.ts')
  })

  it('should report no dead internal file when a file that is no test uses the top of the chain', () => {
    const user = 'libs/b/src/uses-top.ts'
    const withUser = createTestGraph(workspaces, { ...modules, [user]: ['libs/a/src/internal/top.ts'] })
    expect(run({ graph: withUser }).deadFiles).not.toContain('libs/a/src/internal/top.ts')
    expect(run({ graph: withUser }).deadFiles).not.toContain('libs/a/src/internal/leaf.ts')
  })

  describe('an app', () => {
    const runApp = (): UnusedExports => {
      const [result] = findUnusedExports({
        graph,
        workspaces: [
          { workspace: tool, exports: [], entries: ['apps/tool/src/main.ts', 'apps/tool/src/hook.ts'] },
        ],
        importedNames: () => {
          return undefined
        },
        isTagged,
      })
      return result
    }

    it('should report a file that nothing imports, and a chain of files that only a dead file imports', () => {
      expect(runApp().deadFiles).toEqual([
        'apps/tool/src/dead.ts',
        'apps/tool/src/deadChain.ts',
        'apps/tool/src/deadChainEnd.ts',
        'apps/tool/src/ofExample.ts',
        'apps/tool/src/ofPlayground.ts',
        'apps/tool/src/onlyTest.ts',
      ])
    })

    it('should not report the entries, what an entry imports, directly or through others', () => {
      const dead = runApp().deadFiles
      for (const file of ['main', 'hook', 'used', 'chainEnd']) {
        expect(dead).not.toContain(`apps/tool/src/${file}.ts`)
      }
    })

    it('should have no exports, and not report its test support or its tests', () => {
      const result = runApp()
      expect(result.exportCount).toBe(0)
      expect(result.unused).toEqual([])
      expect(result.deadFiles).not.toContain('apps/tool/tests/helper.ts')
      expect(result.deadFiles).not.toContain('apps/tool/tests/onlyTest.test.ts')
    })
  })
})
