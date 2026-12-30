import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { factory } from '../../../yarn.plugin.ts'
import { findLinks } from '../../../yarn.plugin.ts'
import fs from 'node:fs'
import fsExtra from 'fs-extra'
import { getRepoRootDirpath } from '../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import repo from '../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

const links = new Set<string>()

/** What an install of `/repo`, with one workspace, is told. */
function validate(): string[] {
  const errors: string[] = []
  const { hooks } = factory(() => {
    return {
      npath: {
        fromPortablePath: (portablePath: string) => {
          return portablePath
        },
      },
    }
  })
  hooks.validateProject(
    { cwd: '/repo', workspaces: [{ cwd: '/repo' }, { cwd: '/repo/libs/a' }] },
    {
      reportError: (_code, message) => {
        errors.push(upath.toUnix(message))
      },
    }
  )
  return errors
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
  return () => {
    vi.restoreAllMocks()
  }
})

describe('yarn.plugin.ts', () => {
  it.each([
    '/repo/node_modules',
    '/repo/.yarn',
    '/repo/yarn.lock',
    '/repo/package.json',
    '/repo/libs',
    '/repo/libs/a',
    '/repo/libs/a/node_modules',
    '/repo/libs/a/package.json',
  ])('should fail an install when %s is a link, naming it once', (link) => {
    links.add(link)
    expect(validate()).toEqual([expect.stringContaining(`${link} is a link`)])
  })

  it('should let an install go on by any other link, the root itself included', () => {
    links.add('/repo').add('/repo/libs/a/README.md')
    expect(validate()).toEqual([])
  })

  it('should be named in the config of yarn', () => {
    vi.restoreAllMocks()
    const yarnrc = fsExtra.readFileSync(upath.join(getRepoRootDirpath(), repo.paths.yarnrc), 'utf8')
    expect(yarnrc).toContain(`- path: ./${repo.paths.yarnPlugin}\n`)
  })

  it('should take the require of yarn', () => {
    expectTypeOf(factory).parameter(0).toEqualTypeOf<(name: string) => unknown>()
  })
})

describe(findLinks.name, () => {
  it('should name the first link on the way to each file, once, and not the root', () => {
    links.add('/repo').add('/repo/a').add('/repo/a/b').add('/repo/c/d')
    const found = [...findLinks('/repo', ['a/b', 'a/x', './c/d', 'c/e'])]
    expect(found.map(upath.toUnix)).toEqual(['/repo/a', '/repo/c/d'])
  })

  it('should give a set of paths', () => {
    expectTypeOf(findLinks).toEqualTypeOf<(root: string, files: readonly string[]) => Set<string>>()
  })
})
