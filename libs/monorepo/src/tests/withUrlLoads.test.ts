import { afterAll } from 'vitest'
import { createTestGraph } from './helpers/createTestGraph'
import { createTestWorkspace } from './helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findUnusedExports } from '../findUnusedExports'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { withUrlLoads } from '../internal/withUrlLoads'

describe(withUrlLoads.name, () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'with-url-loads-'))
  afterAll(() => {
    fs.removeSync(root)
  })
  const lib = createTestWorkspace('@x/a', 'libs/a')
  const other = createTestWorkspace('@x/b', 'libs/b')
  const tool = createTestWorkspace('@x/tool', 'apps/tool')
  const starter = "new Worker(new URL('./internal/worker.ts', import.meta.url))"
  const files: Record<string, string> = {
    'libs/a/src/start.ts': starter,
    'libs/a/src/internal/worker.ts': '',
    'libs/a/src/other.ts':
      "new URL('../../b/src/b.ts', import.meta.url); new URL('./missing.ts', import.meta.url)",
    'libs/b/src/b.ts': '',
    'apps/tool/src/main.ts': "new URL('./live.ts', import.meta.url)",
    'apps/tool/src/live.ts': '',
    'apps/tool/src/dead.ts': "new URL('./deadWorker.ts', import.meta.url)",
    'apps/tool/src/deadWorker.ts': '',
  }
  for (const [file, code] of Object.entries(files)) {
    fs.outputFileSync(path.join(root, file), code)
  }
  const graph = {
    ...createTestGraph(
      [lib, other, tool],
      Object.fromEntries(
        Object.keys(files).map((file) => {
          return [file, []]
        })
      )
    ),
    root,
  }

  it('should add an edge to the file that a file loads by new URL, in the graph that is a copy', () => {
    const result = withUrlLoads(graph)
    expect(result.modules.get('libs/a/src/start.ts')!.dependencies).toEqual([
      {
        specifier: './internal/worker.ts',
        resolved: 'libs/a/src/internal/worker.ts',
        kind: 'local',
        typeOnly: false,
        circular: false,
      },
    ])
    expect(graph.modules.get('libs/a/src/start.ts')!.dependencies).toEqual([])
  })

  it('should make an edge to another workspace a workspace dependency, and none to a file out of the graph', () => {
    expect(withUrlLoads(graph).modules.get('libs/a/src/other.ts')!.dependencies).toMatchObject([
      { resolved: 'libs/b/src/b.ts', kind: 'workspace', name: '@x/b' },
    ])
  })

  it('should make the file a live file loads live, and the file a dead file loads dead with it', () => {
    const [result] = findUnusedExports({
      graph: withUrlLoads(graph),
      workspaces: [{ workspace: tool, exports: [], entries: ['apps/tool/src/main.ts'] }],
      importedNames: () => {
        return undefined
      },
      isTagged: () => {
        return false
      },
    })
    expect(result.deadFiles).toEqual(['apps/tool/src/dead.ts', 'apps/tool/src/deadWorker.ts'])
  })
})
