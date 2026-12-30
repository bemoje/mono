import type { TagDefinition } from '../src/types/TagDefinition'
import type { TagQuery } from '../src/types/TagQuery'
import type { Tags } from '../src/types/Tags'
import assert from 'node:assert'
import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '../src/filesTagged'
import { globsOf } from '../src/globsOf'
import { indexTags } from '../src/indexTags'
import { isTagged } from '../src/isTagged'
import { it } from 'vitest'
import { minimatch } from 'minimatch'

const tags = defineTags({
  ts: '**/*.ts',
  test: { files: '**/*.test.ts', what: 'a vitest suite' },
  source: 'libs/*/src/**',
  lib: 'libs/**',
  config: ['tsconfig.json', 'libs/*/tsconfig.json'],
  tracked: ['**', '!**/*.temp.ts'],
})
const paths = [
  'libs/a/src/one.ts',
  'libs/a/src/one.test.ts',
  'libs/a/tsconfig.json',
  'tsconfig.json',
  'x.temp.ts',
  'LICENSE',
]
const index = indexTags(tags, paths)

describe(indexTags.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual([...index.byTag.get('test')!], ['libs/a/src/one.test.ts'])
      assert.deepStrictEqual(index.byTag.get('tracked')!.size, 5)
    }).not.toThrow()
  })

  it('should take each path once, in the order given, and give every tag a set', () => {
    const twice = indexTags(tags, ['b', 'a', 'b'])
    expect(twice.paths).toEqual(['b', 'a'])
    expect([...twice.byTag.keys()]).toEqual(['ts', 'test', 'source', 'lib', 'config', 'tracked'])
    expect(twice.byTag.get('ts')!.size).toBe(0)
  })

  it('should read a list in order: the last glob that matches decides, and a ! glob says no', () => {
    const ordered = defineTags({ md: ['**/*.md', '!docs/**', 'docs/keep.md', 'LICENSE'] })
    expect(filesTagged(indexTags(ordered, ['a.md', 'docs/b.md', 'docs/keep.md', 'LICENSE', 'x']), 'md')).toEqual([
      'a.md',
      'docs/keep.md',
      'LICENSE',
    ])
  })

  describe('against a slow reference, for random tags and paths (seeded)', () => {
    // A small seeded generator (mulberry32): the same cases each run
    const random = (seed: number) => {
      return () => {
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
      }
    }
    const SEGMENTS = ['a', 'b', 'src', '.x', 'lib']
    const NAMES = ['a.ts', 'b.test.ts', 'c.js', 'd.temp.ts', '.e', 'src', 'x.d.ts']
    const GLOBS = [
      '**',
      '**/*.ts',
      '!**/*.test.ts',
      'a/**',
      '!a/**',
      '**/src/**',
      '*.ts',
      '!**/.x/**',
      '{a,b}/**',
      '**/*.js',
      'lib/**',
      '!lib/**/*.ts',
      '**/b*',
    ]

    it('should tag each path as the definitions say, in the index and for a path not in it', () => {
      let withGlobs = 0
      for (let seed = 1; seed <= 300; seed++) {
        const next = random(seed)
        const pick = <T>(items: readonly T[]) => {
          return items[Math.floor(next() * items.length)]
        }
        const some = <T>(items: readonly T[], most: number) => {
          return Array.from({ length: Math.floor(next() * (most + 1)) }, () => {
            return pick(items)
          })
        }
        const pathOf = () => {
          return [...some(SEGMENTS, 3), pick(NAMES)].join('/')
        }
        const paths = Array.from({ length: 40 }, pathOf)
        // Each tag is made of tags before it only: no cycle
        const names = ['t0', 't1', 't2', 't3', 't4', 't5']
        const definitions: Record<string, TagDefinition> = {}
        names.forEach((name, i) => {
          const before = names.slice(0, i)
          const files = some(GLOBS, 3)
          definitions[name] =
            next() < 0.4 || !before.length
              ? files
              : {
                  ...(files.length && next() < 0.5 && { files }),
                  ...(next() < 0.5 && { any: some(before, 2) }),
                  ...(next() < 0.4 && { all: some(before, 2) }),
                  ...(next() < 0.4 && { not: some(before, 2) }),
                }
        })
        const all = defineTags(definitions) as Tags<string>
        const argOf = (depth: number): TagQuery => {
          const roll = next()
          if (roll < 0.15 && depth < 2) {
            return {
              or: Array.from({ length: 1 + Math.floor(next() * 3) }, () => {
                return argOf(depth + 1)
              }),
            }
          }
          if (roll < 0.25 && depth < 2) {
            return {
              and: Array.from({ length: 1 + Math.floor(next() * 3) }, () => {
                return argOf(depth + 1)
              }),
            }
          }
          return roll < 0.45 ? `!${pick(names)}` : pick(names)
        }
        const query = Array.from({ length: Math.floor(next() * 4) }, () => {
          return argOf(0)
        })

        const index = indexTags(all, paths)
        const found = filesTagged(index, ...query)
        expect(found, `seed ${seed}`).toEqual(
          index.paths.filter((path) => {
            return reference(all, path, query)
          })
        )
        const elsewhere = pathOf()
        expect(isTagged(all, elsewhere, ...query), `seed ${seed}: ${elsewhere}`).toBe(
          reference(all, elsewhere, query)
        )
        // Where the query has globs, they select the same paths
        const globs = globsOf(all, ...query)
        if (globs.ok) {
          withGlobs++
          const matches = (path: string, list: readonly string[]) => {
            return list.some((glob) => {
              return minimatch(path, glob, { dot: true })
            })
          }
          expect(
            index.paths.filter((path) => {
              return matches(path, globs.include) && !matches(path, globs.exclude)
            }),
            `seed ${seed}`
          ).toEqual(found)
        }
      }
      expect(withGlobs).toBeGreaterThan(30)
    })
  })
})

/**
 * Whether a path is selected by a query, read straight from the definitions as their documentation says, slowly and
 * without the code under test: the reference the index is held to.
 */
function reference(tags: Tags<string>, path: string, query: readonly TagQuery[]): boolean {
  const has = (name: string): boolean => {
    const value = tags.definitions[name]
    const isLong = typeof value === 'object' && !Array.isArray(value)
    const long = (isLong ? value : { files: value }) as {
      files?: string | string[]
      any?: string[]
      all?: string[]
      not?: string[]
    }
    const files = [long.files ?? []].flat()
    const any = long.any ?? []
    const all = long.all ?? []
    const not = long.not ?? []
    if (!files.length && !any.length && !all.length && !not.length) {
      return false
    }
    let isInFiles = false
    for (const glob of files) {
      if (glob.startsWith('!')) {
        isInFiles = minimatch(path, glob.slice(1), { dot: true }) ? false : isInFiles
      } else {
        isInFiles = minimatch(path, glob, { dot: true }) || isInFiles
      }
    }
    const base = files.length || any.length ? isInFiles || any.some(has) : true
    return base && all.every(has) && !not.some(has)
  }
  const selects = (arg: TagQuery): boolean => {
    if (typeof arg !== 'string') {
      return 'or' in arg ? arg.or.some(selects) : arg.and.every(selects)
    }
    return arg.startsWith('!') ? !has(arg.slice(1)) : has(arg)
  }
  return query.every(selects)
}
