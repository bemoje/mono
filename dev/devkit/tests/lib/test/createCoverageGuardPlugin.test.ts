import { beforeEach } from 'vitest'
import { createCoverageGuardPlugin } from '../../../src/lib/test/createCoverageGuardPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import type { Plugin } from 'vitest/config'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn() } }
})

const start = (enabled: boolean) => {
  const configure = createCoverageGuardPlugin().configureVitest as unknown as (context: object) => void
  configure({
    vitest: { config: { root: '/repo', coverage: { enabled, reportsDirectory: '/repo/.dist/coverage' } } },
  })
}
const linkAt = (link: string) => {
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

describe(createCoverageGuardPlugin.name, () => {
  it('should fail a run with coverage whose folder is a link or behind one, naming the link', () => {
    for (const link of ['/repo/.dist', '/repo/.dist/coverage']) {
      linkAt(link)
      expect(() => {
        start(true)
      }).toThrow(`${link} is a link`)
    }
  })

  it('should let every other run start', () => {
    start(true)
    linkAt('/repo/.dist')
    start(false)
  })

  it('should give a plugin', () => {
    expectTypeOf(createCoverageGuardPlugin).toEqualTypeOf<() => Plugin>()
  })
})
