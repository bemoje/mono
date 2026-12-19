import { createLibIndexFiles } from '../createLibIndexFiles'
import { createTestWorkspace } from '../internal/createTestWorkspace'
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
const workspace = createTestWorkspace('@fix/lib', 'libs/lib')

function indexOfLib(filesInSrc: Record<string, string>) {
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
    const folder = dir.replace(/\/$/, '')
    return paths
      .filter((file) => {
        return options.recursive ? file.startsWith(`${folder}/`) : upath.dirname(file) === folder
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
  return createLibIndexFiles(workspace)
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
})
