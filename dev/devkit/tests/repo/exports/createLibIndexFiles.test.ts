import { createLibIndexFiles } from '../../../src/repo/exports/createLibIndexFiles'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readdirSync: vi.fn(), readFileSync: vi.fn() } }
})

const SRC = '/repo/libs/lib/src'

function indexOfLib(filesInSrc: Record<string, string>, packageJson: object = {}) {
  const files = Object.fromEntries(
    Object.entries(filesInSrc).map(([path, content]) => {
      return [`${SRC}/${path}`, content]
    })
  )
  const paths = Object.keys(files)
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return paths.some((file) => {
      return file.startsWith(String(path))
    })
  })
  vi.mocked(fs.readdirSync).mockImplementation(((dir: string, options: { recursive?: boolean }) => {
    const directory = dir.replace(/\/$/, '')
    return paths
      .filter((file) => {
        return options.recursive ? file.startsWith(`${directory}/`) : upath.dirname(file) === directory
      })
      .map((file) => {
        return {
          name: upath.basename(file),
          parentPath: upath.dirname(file),
          isFile: () => {
            return true
          },
        }
      })
  }) as never)
  vi.mocked(fs.readFileSync).mockImplementation(((path: string) => {
    return files[path]
  }) as never)
  return createLibIndexFiles(createTestWorkspace('@fix/lib', 'libs/lib', packageJson))
}

describe(createLibIndexFiles.name, () => {
  it('should take exports only from src and src/types', () => {
    const { indexTs, exports, problems } = indexOfLib({
      'foo.ts': 'export function foo() {}',
      'types/Bar.ts': 'export type Bar = string',
      'internal/helper.ts': 'export function helper() {}',
    })
    expect(Object.keys(exports)).toEqual(['.', './foo', './Bar'])
    expect(indexTs).toBe("export { foo } from './foo'\nexport type { Bar } from './types/Bar'\n")
    expect(problems).toEqual([])
  })

  it('should skip test files and temp files', () => {
    const { exports, problems } = indexOfLib({
      'foo.ts': 'export function foo() {}',
      'foo.test.ts': 'export function other() {}',
      'foo.temp.ts': 'export function other() {}',
      'tests/foo.test.ts': 'export default 1',
    })
    expect(Object.keys(exports)).toEqual(['.', './foo'])
    expect(problems).toEqual([])
  })

  it('should report a default export as a problem', () => {
    const { problems } = indexOfLib({ 'foo.ts': 'export default function foo() {}' })
    expect(problems).toMatchObject([{ file: 'libs/lib/src/foo.ts', key: 'export' }])
  })

  describe('side-effect entries', () => {
    const enable = { sideEffects: ['./src/internal/enable.ts'] }

    it('should export each file that sideEffects names by its name, after the files', () => {
      const { exports, indexTs, problems } = indexOfLib(
        { 'foo.ts': 'export function foo() {}', 'internal/enable.ts': "import { foo } from '../foo'\nfoo()" },
        enable
      )
      expect(exports).toEqual({
        '.': './src/index.ts',
        './foo': './src/foo.ts',
        './enable': './src/internal/enable.ts',
      })
      expect(indexTs).toBe("export { foo } from './foo'\n")
      expect(problems).toEqual([])
    })

    it('should report a file that exports something', () => {
      const { problems } = indexOfLib({ 'internal/enable.ts': 'export function enable() {}' }, enable)
      expect(problems).toMatchObject([{ file: 'libs/lib/src/internal/enable.ts', key: 'export' }])
    })

    it('should report a file that is not in a directory of src other than types, or is not there', () => {
      for (const source of [
        './src/enable.ts',
        './src/types/enable.ts',
        './enable.ts',
        './src/internal/enable.js',
      ]) {
        const { problems } = indexOfLib({}, { sideEffects: [source] })
        expect(problems).toMatchObject([{ key: 'sideEffects' }])
      }
      expect(indexOfLib({}, enable).problems).toMatchObject([{ key: 'sideEffects', message: /no such file/ }])
    })

    it('should report a name that is also the name of an export', () => {
      const { problems } = indexOfLib(
        { 'enable.ts': 'export function enable() {}', 'internal/enable.ts': '' },
        enable
      )
      expect(problems).toMatchObject([{ file: 'libs/lib/package.json', key: 'exports["./enable"]' }])
    })
  })
})
