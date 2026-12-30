import { beforeEach } from 'vitest'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findStrayLibImports } from '../../../src/lib/build/findStrayLibImports'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: { existsSync: vi.fn(), readFileSync: vi.fn(), realpathSync: { native: vi.fn() }, statSync: vi.fn() },
  }
})

const INDEX = '/repo/libs/a/src/index.ts'
const SECRET = '/repo/libs/b/src/secret.ts'
const files = new Map<string, string>()
const links = new Map<string, string>()
const find = (index: string) => {
  files.set(INDEX, index)
  return findStrayLibImports(createTestWorkspace('@fix/a', 'libs/a'))
}

beforeEach(() => {
  files.clear()
  links.clear()
  files.set(SECRET, 'export type Secret = 1')
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return files.has(String(path)) || links.has(String(path))
  })
  vi.mocked(fs.statSync).mockReturnValue({
    isFile: () => {
      return true
    },
  } as never)
  vi.mocked(fs.readFileSync).mockImplementation(((path: string) => {
    return files.get(path)
  }) as never)
  vi.mocked(fs.realpathSync.native).mockImplementation(((path: string) => {
    return links.get(path) ?? path
  }) as never)
})

describe(findStrayLibImports.name, () => {
  it.each([
    "import { x } from '../../b/src/secret'",
    "import type { Secret } from '../../b/src/secret'",
    "export type { Secret } from '../../b/src/secret.ts'",
    "export type X = import('../../b/src/secret').Secret",
    "export const x = import('../../b/src/secret')",
  ])('should find a path out of the lib: %s', (code) => {
    expect(find(code)).toEqual([expect.stringContaining(`which is ${SECRET}: outside the directory of the lib`)])
  })

  it('should find a link out of the lib, however deep, by the file that imports it', () => {
    files.set('/repo/libs/a/src/types/X.ts', "export type { Secret } from './link'")
    links.set('/repo/libs/a/src/types/link.ts', SECRET)
    expect(find("export type * from './types/X'")).toEqual([
      expect.stringContaining('/repo/libs/a/src/types/X.ts imports "./link"'),
    ])
  })

  it('should find nothing for own files, also in a circle or by a link in the lib, and for packages', () => {
    files.set('/repo/libs/a/src/x.ts', "import './index'\nimport '@fix/b/secret'")
    links.set('/repo/libs/a/src/alias.ts', '/repo/libs/a/src/x.ts')
    expect(find("import './x'\nimport './alias'\nimport 'node:fs'\nimport './not-there'")).toEqual([])
  })
})
