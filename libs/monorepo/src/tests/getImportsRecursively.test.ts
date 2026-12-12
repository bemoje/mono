import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createDependencyGraph } from '../createDependencyGraph'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportsRecursively } from '../getImportsRecursively'
import { it } from 'vitest'
import upath from 'upath'

describe(getImportsRecursively.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should follow the imports of an entry point and list what is depended on', async () => {
    const result = await getImportsRecursively(['libs/a/src/index.ts'], { root: fixture.root })
    expect(result).toEqual({
      filepaths: [
        'libs/a/src/index.ts',
        'libs/a/src/one.ts',
        'libs/a/src/two.ts',
        'libs/b/src/index.ts',
        'libs/b/src/bee.ts',
      ],
      // Only what the files of '@fix/a' import.
      local: {
        external: { '@scope/pkg': '^3.0.0', 'ext-one': '^1.2.3', 'only-types': '^4.0.0' },
        typeOnly: ['only-types'],
        builtin: ['fs'],
        internal: ['@fix/b'],
      },
      // Also what the files of '@fix/b' import.
      recursive: {
        external: {
          '@scope/pkg': '^3.0.0',
          '@types/ext-two': '^2.1.0',
          'ext-one': '^1.2.3',
          'ext-two': '^2.0.0',
          'only-types': '^4.0.0',
        },
        typeOnly: ['only-types'],
        builtin: ['fs', 'path'],
        internal: ['@fix/b'],
      },
    })
  })

  it('should accept absolute entry points and several of them', async () => {
    const entryPoints = ['libs/a/src/two.ts', 'libs/a/src/one.ts'].map((entry) => {
      return upath.join(fixture.root, entry)
    })
    const result = await getImportsRecursively(entryPoints, { root: fixture.root })
    expect(result.filepaths).toEqual([
      'libs/a/src/two.ts',
      'libs/b/src/index.ts',
      'libs/b/src/bee.ts',
      'libs/a/src/one.ts',
    ])
  })

  it('should read from a given graph instead of creating one', async () => {
    const graph = await createDependencyGraph({ root: fixture.root })
    const result = await getImportsRecursively(['libs/b/src/index.ts'], { graph })
    expect(result.filepaths).toEqual(['libs/b/src/index.ts', 'libs/b/src/bee.ts'])
    expect(result.local).toEqual(result.recursive)
    expect(result.local.internal).toEqual([])
  })

  it('should throw if an entry point does not exist', async () => {
    await expect(getImportsRecursively(['libs/a/src/nope.ts'], { root: fixture.root })).rejects.toThrow(
      'Entry point not found: libs/a/src/nope.ts'
    )
  })

  it('should throw if an entry point is a file that the dependency graph leaves out', async () => {
    await expect(getImportsRecursively(['libs/a/src/thing.example.ts'], { root: fixture.root })).rejects.toThrow(
      'Entry point is not in the dependency graph: libs/a/src/thing.example.ts'
    )
  })

  it('should default to the repo that contains the current working directory', async () => {
    // A file of this repo that imports nothing.
    const result = await getImportsRecursively(['libs/monorepo/src/SemanticExtnamePrefix.ts'])
    expect(result).toEqual({
      filepaths: ['libs/monorepo/src/SemanticExtnamePrefix.ts'],
      local: { external: {}, typeOnly: [], builtin: [], internal: [] },
      recursive: { external: {}, typeOnly: [], builtin: [], internal: [] },
    })
  })

  it('should throw if the entry points are in different workspaces', async () => {
    await expect(
      getImportsRecursively(['libs/a/src/index.ts', 'libs/b/src/index.ts'], { root: fixture.root })
    ).rejects.toThrow('All entry points must be in the same workspace. Got: @fix/a, @fix/b')
  })

  it('should throw if an import cannot be resolved', async () => {
    await expect(getImportsRecursively(['apps/app/src/main.ts'], { root: fixture.root })).rejects.toThrow(
      'Could not resolve "./missing", imported in apps/app/src/main.ts'
    )
  })
})
