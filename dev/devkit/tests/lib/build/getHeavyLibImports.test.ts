import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getHeavyLibImports } from '../../../src/lib/build/getHeavyLibImports'
import { it } from 'vitest'
import { measureImports } from '../../../src/lib/build/measureImports'
import { vi } from 'vitest'

vi.mock('../../../src/lib/build/measureImports')

const lib = new Workspace({
  path: 'libs/a',
  root: '/repo',
  packageJson: {
    name: '@fix/a',
    exports: {
      '.': './src/index.ts',
      './one': './src/one.ts',
      './two': './src/two.ts',
      './T': './src/types/T.ts',
    },
  },
})

/** Measures each import by the file it is from: the source files take 1000 bytes. */
function mockBytes(bytesOf: (file: string, name: string) => number) {
  vi.mocked(measureImports).mockImplementation(async (imports) => {
    return imports.map(({ name, file }) => {
      return file.includes('/src/') ? 1000 : bytesOf(file, name)
    })
  })
}

describe(getHeavyLibImports.name, () => {
  it('should find none where each import takes about what its source takes, and measure no type', async () => {
    mockBytes(() => {
      return 1052
    })
    expect(await getHeavyLibImports(lib)).toEqual([])
    const measured = vi.mocked(measureImports).mock.calls.flatMap(([imports]) => {
      return imports
    })
    expect(new Set(measured)).toEqual(
      new Set([
        { name: 'one', file: '/repo/libs/a/src/one.ts' },
        { name: 'two', file: '/repo/libs/a/src/two.ts' },
        { name: 'one', file: '/repo/libs/a/dist/lib/one.js' },
        { name: 'two', file: '/repo/libs/a/dist/lib/two.js' },
        { name: 'one', file: '/repo/libs/a/dist/lib/index.js' },
        { name: 'two', file: '/repo/libs/a/dist/lib/index.js' },
      ])
    )
  })

  it('should name an import that takes more, by its subpath and from the index', async () => {
    mockBytes((_file, name) => {
      return name === 'two' ? 1053 : 900
    })
    expect(await getHeavyLibImports(lib)).toEqual([
      'two from lib/two.js: 1053 bytes, where its source takes 1000',
      'two from lib/index.js: 1053 bytes, where its source takes 1000',
    ])
  })

  it('should name an import that takes more from the index only', async () => {
    mockBytes((file) => {
      return file.endsWith('index.js') ? 13_964 : 1000
    })
    expect(await getHeavyLibImports(lib)).toHaveLength(2)
  })

  it('should be typed as a promise of lines, and take a workspace', () => {
    expectTypeOf(getHeavyLibImports).returns.resolves.toEqualTypeOf<string[]>()
    expectTypeOf<Workspace>().toExtend<Parameters<typeof getHeavyLibImports>[0]>()
  })
})
