import type { DependencyGraph } from '../types/DependencyGraph'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createDependencyGraph } from '../createDependencyGraph'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { createTestGraph } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getExternalDependencyVersions } from '../getExternalDependencyVersions'
import { it } from 'vitest'

describe(getExternalDependencyVersions.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let graph: DependencyGraph

  beforeAll(async () => {
    fixture = createFixtureRepo()
    graph = await createDependencyGraph({ root: fixture.root })
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should map the imported packages to a caret range of the installed version, sorted by name', () => {
    const modules = [graph.modules.get('libs/a/src/one.ts')!, graph.modules.get('libs/a/src/two.ts')!]
    const versions = getExternalDependencyVersions(modules, fixture.root)
    expect(versions).toEqual({ '@scope/pkg': '^3.0.0', 'ext-one': '^1.2.3', 'only-types': '^4.0.0' })
    expect(Object.keys(versions)).toEqual(['@scope/pkg', 'ext-one', 'only-types'])
  })

  it('should include the @types package of a package that has no types of its own', () => {
    const versions = getExternalDependencyVersions([graph.modules.get('libs/b/src/bee.ts')!], fixture.root)
    expect(versions).toEqual({ '@types/ext-two': '^2.1.0', 'ext-two': '^2.0.0' })
  })

  it('should map a package that is not installed to an empty string', () => {
    const { modules } = createTestGraph([], { 'libs/a/src/ghost.ts': ['ghost'] })
    expect(getExternalDependencyVersions([...modules.values()], fixture.root)).toEqual({ ghost: '' })
  })

  it('should return an empty object if nothing external is imported', () => {
    expect(getExternalDependencyVersions([graph.modules.get('libs/a/src/index.ts')!], fixture.root)).toEqual({})
    expect(getExternalDependencyVersions([], fixture.root)).toEqual({})
  })
})
