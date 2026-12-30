import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'
import { checkToolFolders } from '../../../src/repo/files/checkToolFolders'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn() } }
})

const linkAt = (link?: string) => {
  vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
    return {
      isSymbolicLink: () => {
        return path === link
      },
    }
  }) as never)
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe(checkToolFolders.name, () => {
  it.each([
    '/repo/.cache',
    '/repo/.cache/eslint',
    '/repo/.cache/prettier',
    '/repo/.cache/knip',
    '/repo/.cache/vitest',
    '/repo/.cache/tsc',
    '/repo/node_modules',
    '/repo/node_modules/.cache',
    '/repo/node_modules/.vite-temp',
    '/repo/node_modules/.vitest-cache',
  ])('should refuse %s when it is a link to nothing', (link) => {
    linkAt(link)
    expect(() => {
      return checkToolFolders('/repo')
    }).toThrow(`${link} is a link`)
  })

  it('should take folders that are no links', () => {
    linkAt()
    expect(() => {
      return checkToolFolders('/repo')
    }).not.toThrow()
  })

  it('should give nothing', () => {
    expectTypeOf(checkToolFolders).toEqualTypeOf<(root: string) => void>()
  })
})
