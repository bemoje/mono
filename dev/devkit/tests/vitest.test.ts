import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findLinks } from '../../../yarn.plugin.ts'
import fs from 'node:fs'
import { it } from 'vitest'
import repo from '../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

// What starts vitest does its work as it is loaded: tested is what it asks
describe(findLinks.name, () => {
  const links = new Set<string>()

  const linksWhereVitestWrites = () => {
    return [...findLinks('/repo', repo.root.installedCaches)].map(upath.toUnix)
  }

  beforeEach(() => {
    links.clear()
    vi.spyOn(fs, 'lstatSync').mockImplementation(((path: string) => {
      return {
        isSymbolicLink: () => {
          return links.has(upath.toUnix(path))
        },
      }
    }) as never)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    '/repo/node_modules',
    '/repo/node_modules/.cache',
    '/repo/node_modules/.vite-temp',
    '/repo/node_modules/.vitest-cache',
  ])('should find a link where vitest writes, which keeps vitest from starting: %s', (link) => {
    links.add(link)
    expect(linksWhereVitestWrites()).toEqual([link])
  })

  it('should find none where no directory of what vitest writes is a link', () => {
    links.add('/repo').add('/repo/node_modules/vitest').add('/repo/libs')
    expect(linksWhereVitestWrites()).toEqual([])
  })
})
