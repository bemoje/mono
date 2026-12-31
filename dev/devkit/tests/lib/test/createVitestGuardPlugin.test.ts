import { beforeEach } from 'vitest'
import { createVitestGuardPlugin } from '../../../src/lib/test/createVitestGuardPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import type { Plugin } from 'vitest/config'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn() } }
})

const start = (enabled: boolean) => {
  const configure = createVitestGuardPlugin().configureVitest as unknown as (context: object) => void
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

describe(createVitestGuardPlugin.name, () => {
  it('should fail a run with coverage whose directory is a link or behind one, naming the link', () => {
    for (const link of ['/repo/.dist', '/repo/.dist/coverage']) {
      linkAt(link)
      expect(() => {
        start(true)
      }).toThrow(`${link} is a link`)
    }
  })

  it('should fail every run whose cache is behind a link to nothing', () => {
    linkAt('/repo/.cache')
    expect(() => {
      start(false)
    }).toThrow('/repo/.cache is a link')
  })

  it('should let every other run start', () => {
    expect(() => {
      start(true)
    }).not.toThrow()
    linkAt('/repo/.dist')
    expect(() => {
      start(false)
    }).not.toThrow()
  })

  it('should give a plugin', () => {
    expectTypeOf(createVitestGuardPlugin).toEqualTypeOf<() => Plugin>()
  })
})
