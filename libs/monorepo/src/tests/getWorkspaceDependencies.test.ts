import { createTestGraph } from '../internal/createTestGraph'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceDependencies } from '../getWorkspaceDependencies'
import { it } from 'vitest'

describe(getWorkspaceDependencies.name, () => {
  const a = createTestWorkspace('@fix/a', 'libs/a')
  const b = createTestWorkspace('@fix/b', 'libs/b')
  const c = createTestWorkspace('@fix/c', 'libs/c')
  const graph = createTestGraph([a, b, c], {
    'libs/a/src/index.ts': ['libs/a/src/one.ts'],
    'libs/a/src/one.ts': ['libs/b/src/index.ts', 'node:fs', 'ext-a'],
    'libs/a/src/one.test.ts': ['libs/a/src/one.ts', 'test-only'],
    'libs/b/src/index.ts': ['libs/b/src/bee.ts'],
    'libs/b/src/bee.ts': ['libs/c/src/index.ts', 'libs/a/src/index.ts', 'node:path', 'ext-b'],
    'libs/c/src/index.ts': ['ext-c'],
  })

  it('should list what the source files of the workspace import themselves', () => {
    expect(getWorkspaceDependencies(a, graph)).toEqual({
      builtin: ['fs'],
      external: ['ext-a'],
      typeOnly: [],
      internal: ['@fix/b'],
    })
  })

  it('should not count what test files import', () => {
    expect(getWorkspaceDependencies(a, graph).external).not.toContain('test-only')
    expect(getWorkspaceDependencies(a, graph, { recursive: true }).external).not.toContain('test-only')
  })

  it('should follow imports into other workspaces when recursive', () => {
    expect(getWorkspaceDependencies(a, graph, { recursive: true })).toEqual({
      builtin: ['fs', 'path'],
      external: ['ext-a', 'ext-b', 'ext-c'],
      typeOnly: [],
      // Not '@fix/a' itself, although '@fix/b' imports it back.
      internal: ['@fix/b', '@fix/c'],
    })
  })

  it('should return empty lists for a workspace without modules in the graph', () => {
    const unknown = createTestWorkspace('@fix/d', 'libs/d')
    expect(getWorkspaceDependencies(unknown, graph)).toEqual({
      builtin: [],
      external: [],
      typeOnly: [],
      internal: [],
    })
  })
})
