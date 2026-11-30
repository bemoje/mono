import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createDependencyGraph } from './createDependencyGraph'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportsRecursively } from './getImportsRecursively'
import { it } from 'vitest'
import upath from 'upath'

describe(getImportsRecursively.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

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
        external: { '@scope/pkg': '^3.0.0', 'ext-one': '^1.2.3' },
        builtin: ['fs'],
        internal: ['@fix/b'],
      },
      // Also what the files of '@fix/b' import.
      recursive: {
        external: { '@scope/pkg': '^3.0.0', '@types/ext-two': '^2.1.0', 'ext-one': '^1.2.3', 'ext-two': '^2.0.0' },
        builtin: ['fs', 'path'],
        internal: ['@fix/b'],
      },
    })
  })

  it('should accept absolute entry points and several of them', async () => {
    const entryPoints = ['libs/a/src/two.ts', 'libs/a/src/one.ts'].map((entry) => upath.join(fixture.root, entry))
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
