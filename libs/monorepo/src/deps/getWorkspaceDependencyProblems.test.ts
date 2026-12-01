import type { DependencyGraph } from './DependencyGraph'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createDependencyGraph } from './createDependencyGraph'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../workspace/findWorkspace'
import fs from 'fs-extra'
import { getWorkspaceDependencyProblems } from './getWorkspaceDependencyProblems'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspaceDependencyProblems.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let graph: DependencyGraph

  beforeAll(async () => {
    fixture = createFixtureRepo()
    // A test file that imports a package which only the root package.json lists.
    fs.outputFileSync(
      upath.join(fixture.root, 'libs/b/src/bee.test.ts'),
      "import { bee } from './bee'\nimport { rootDep } from 'root-dep'\n\nrootDep(bee)\n"
    )
    graph = await createDependencyGraph({ root: fixture.root, includeTests: true })
  })
  afterAll(() => fixture.cleanup())

  const problemsOf = (name: string) =>
    getWorkspaceDependencyProblems(findWorkspace(name, graph.workspaces)!, graph)

  it('should report unused, missing and missing dev dependencies', () => {
    expect(problemsOf('@fix/a')).toEqual({
      origin: 'libs',
      workspace: '@fix/a',
      // Listed in dependencies, never imported.
      unused: ['unused-dep'],
      // Imported by two.ts, not listed. '@fix/b' is not reported: it is one of the tsconfig paths.
      missing: ['@scope/pkg'],
      // Imported by one.test.ts, not listed.
      missingDev: ['ext-two'],
    })
  })

  it('should leave out the properties with nothing to report', () => {
    expect(problemsOf('@fix/b')).toEqual({ origin: 'libs', workspace: '@fix/b', missing: ['ext-two'] })
  })

  it('should not report a dependency as missing if the root package.json lists it', () => {
    // bee.test.ts imports 'root-dep', which only the root package.json lists.
    expect(problemsOf('@fix/b')?.missingDev).toBeUndefined()
  })

  it('should report it as missing if the root package.json lists no dependencies at all', async () => {
    const other = createFixtureRepo()
    try {
      fs.outputJsonSync(upath.join(other.root, 'package.json'), { name: 'fixture', workspaces: ['libs/*'] })
      fs.outputFileSync(
        upath.join(other.root, 'libs/b/src/bee.test.ts'),
        "import { bee } from './bee'\nimport { rootDep } from 'root-dep'\n\nrootDep(bee)\n"
      )
      const otherGraph = await createDependencyGraph({ root: other.root, includeTests: true })
      const b = findWorkspace('@fix/b', otherGraph.workspaces)!
      expect(getWorkspaceDependencyProblems(b, otherGraph)?.missingDev).toEqual(['root-dep'])
    } finally {
      other.cleanup()
    }
  })

  it('should return undefined if there are no problems', () => {
    expect(problemsOf('app')).toBeUndefined()
  })

  it('should not check test files if the graph was created without them', async () => {
    const withoutTests = await createDependencyGraph({ root: fixture.root })
    const a = findWorkspace('@fix/a', withoutTests.workspaces)!
    expect(getWorkspaceDependencyProblems(a, withoutTests)?.missingDev).toBeUndefined()
  })
})
