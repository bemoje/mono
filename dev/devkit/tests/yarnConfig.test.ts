import type { Yarn } from '@yarnpkg/types'
import { afterEach } from 'vitest'
import { checkPackageFiles } from '../../../yarn.config.ts'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { raiseToHighestRange } from '../../../yarn.config.ts'
import upath from 'upath'
import yarnConfig from '../../../yarn.config.ts'
import { vi } from 'vitest'

type Declared = { ident: string; range: string; cwd: string; type?: string }

/** A `Yarn` that lists these declarations, and keeps what each is told: an update, or an error. */
function run(declared: Declared[]) {
  const told: string[] = []
  const dependencies = declared.map(({ ident, range, cwd, type = 'dependencies' }) => {
    return {
      ident,
      range,
      type,
      workspace: { cwd, ident: cwd },
      update: vi.fn((to: string) => {
        return told.push(`${cwd} ${ident} ${range} -> ${to}`)
      }),
      error: vi.fn((message: string) => {
        return told.push(`${cwd} error ${message}`)
      }),
    }
  })
  raiseToHighestRange({
    Yarn: {
      dependencies: () => {
        return dependencies
      },
    } as never,
  })
  return told
}

describe(raiseToHighestRange.name, () => {
  it('should raise every workspace to the highest range by version, not by string', () => {
    expect(
      run([
        { ident: 'x', range: '^10.9.0', cwd: 'libs/a' },
        { ident: 'x', range: '^10.17.0', cwd: 'libs/b' },
        { ident: 'x', range: '^9.0.0', cwd: '.', type: 'devDependencies' },
        { ident: 'x', range: '^10.17.0', cwd: 'libs/c' },
      ])
    ).toEqual(['libs/a x ^10.9.0 -> ^10.17.0', '. x ^9.0.0 -> ^10.17.0'])
  })

  it('should make the playground follow, lowered or raised, and never lead', () => {
    expect(
      run([
        { ident: 'x', range: '^1.0.0', cwd: 'libs/a' },
        { ident: 'x', range: '^2.0.0', cwd: 'dev/playground' },
        { ident: 'y', range: '^1.0.0', cwd: 'libs/a' },
        { ident: 'y', range: '^0.5.0', cwd: 'dev/playground' },
      ])
    ).toEqual(['dev/playground x ^2.0.0 -> ^1.0.0', 'dev/playground y ^0.5.0 -> ^1.0.0'])
  })

  it('should leave a package that only the playground lists, peer ranges and workspace ranges as they are', () => {
    expect(
      run([
        { ident: 'only', range: '^1.0.0', cwd: 'dev/playground' },
        { ident: 'p', range: '^1.0.0 || ^2.0.0', cwd: 'libs/a', type: 'peerDependencies' },
        { ident: 'p', range: '^3.0.0', cwd: 'libs/b' },
        { ident: '@fix/a', range: 'workspace:^', cwd: 'libs/b' },
        { ident: '@fix/a', range: 'workspace:*', cwd: 'libs/c' },
      ])
    ).toEqual([])
  })

  it('should fail, once, and update nothing, for two forms of one lowest version', () => {
    const told = run([
      { ident: 'x', range: '^1.2.0', cwd: 'libs/a' },
      { ident: 'x', range: '~1.2.0', cwd: 'libs/b' },
      { ident: 'x', range: '^0.1.0', cwd: 'dev/playground' },
    ])
    expect(told).toEqual([
      `libs/a error x: same lowest version, different ranges: libs/a (^1.2.0), libs/b (~1.2.0)`,
    ])
  })

  it('should fail for a range that is no semver range, and not for one that all share', () => {
    const told = run([
      { ident: 'x', range: 'https://example.test/x.tgz', cwd: 'libs/a' },
      { ident: 'x', range: '^1.0.0', cwd: 'libs/b' },
      { ident: 'z', range: 'latest', cwd: 'libs/a' },
      { ident: 'z', range: 'latest', cwd: 'libs/b' },
    ])
    expect(told).toEqual([expect.stringContaining('x: no semver range to compare')])
  })
})

describe(checkPackageFiles.name, () => {
  const links = new Set<string>()
  const Yarn = {
    dependencies: vi.fn(() => {
      return []
    }),
    workspaces: () => {
      return [{ cwd: '.' }, { cwd: 'libs/a' }]
    },
  }
  const spyOnLinks = (...names: string[]) => {
    links.clear()
    names.forEach((name) => {
      return links.add(name)
    })
    vi.spyOn(fs, 'lstatSync').mockImplementation(((path: string) => {
      return {
        isSymbolicLink: () => {
          return links.has(upath.relative(upath.resolve(import.meta.dirname, '../../..'), path))
        },
      }
    }) as never)
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['package.json', 'libs', 'libs/a', 'libs/a/package.json'])(
    'should stop the constraints before any rule when %s is a link',
    (link) => {
      spyOnLinks(link)
      Yarn.dependencies.mockClear()
      expect(() => {
        yarnConfig.constraints({ Yarn } as never)
      }).toThrow('is a link')
      expect(Yarn.dependencies).not.toHaveBeenCalled()
    }
  )

  it('should let them go on by any other link', () => {
    spyOnLinks('libs/a/README.md', 'libs/b')
    yarnConfig.constraints({ Yarn } as never)
    expect(Yarn.dependencies).toHaveBeenCalled()
  })

  it('should take what the constraints are given', () => {
    expectTypeOf(checkPackageFiles).parameter(0).toEqualTypeOf<{ Yarn: Yarn.Constraints.Yarn }>()
  })
})
