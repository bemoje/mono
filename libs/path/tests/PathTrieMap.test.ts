import type { TrieNode } from '../src/types/TrieNode'
import { PathTrieMap } from '../src/PathTrieMap'
import { TrieMap } from 'mnemonist'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { inspect } from 'node:util'
import { it } from 'vitest'

describe(PathTrieMap.name, () => {
  it('examples', () => {
    expect(() => {
      const trie = new PathTrieMap<number>()
      trie.set('dev/playground/src/triemap.ts', 1)
      trie.set('dev\\playground\\src\\allLibs.ts', 2)
      trie.set(['.temp', 'next.md'], 3)

      assert.strictEqual(trie.has('.temp/next.md'), true, 'has')
      assert.strictEqual(trie.get(['dev', 'playground/src', 'allLibs.ts']), 2, 'get')

      trie.update('.temp/next.md', (oldValue) => {
        return (oldValue ?? 0) + 1
      })
      assert.strictEqual(trie.get('.temp/next.md'), 4, 'update')

      assert.deepStrictEqual(
        new Map(trie.find('dev')),
        new Map([
          ['dev/playground/src/triemap.ts', 1],
          ['dev/playground/src/allLibs.ts', 2],
        ]),
        'find'
      )
      assert.deepStrictEqual(trie.find('.temp', { array: true }), [[['.temp', 'next.md'], 4]], 'find, segments')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should make an empty trie', () => {
      const trie = new PathTrieMap<number>()
      expect(trie.size).toBe(0)
      expect([...trie]).toEqual([])
    })
  })

  describe(PathTrieMap.from.name, () => {
    it('should take the entries of an object', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1, 'a\\c': 2 }))
      expectTypeOf(trie).toEqualTypeOf<PathTrieMap<number>>()
      expect(sortedEntries(trie)).toEqual([
        ['a/b', 1],
        ['a/c', 2],
      ])
    })

    it('should take a Map', () => {
      const trie = PathTrieMap.from(new Map([['a/b', 'x']]))
      expectTypeOf(trie).toEqualTypeOf<PathTrieMap<string>>()
      expect([...trie]).toEqual([['a/b', 'x']])
    })

    it('should take pairs, with a path as a string or as segments', () => {
      const trie = PathTrieMap.from([
        ['a', 1],
        [['b', 'c'], 2],
      ])
      expectTypeOf(trie).toEqualTypeOf<PathTrieMap<number>>()
      expect(sortedEntries(trie)).toEqual([
        ['a', 1],
        ['b/c', 2],
      ])
    })

    it('should take any iterable of pairs, as the entries of another trie', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1, '/c': 2 }))
      const copy = PathTrieMap.from(trie)
      expectTypeOf(copy).toEqualTypeOf<PathTrieMap<number>>()
      expect(sortedEntries(copy)).toEqual(sortedEntries(trie))
      copy.set('a/b', 3).delete('/c')
      expect(trie.get('a/b')).toBe(1)
      expect(trie.has('/c')).toBe(true)
    })

    it('should set what revive returns for the value and the segments of each pair', () => {
      const pairs: Array<[string | string[], string]> = [
        ['/usr//bin', 'x'],
        [['b', 'c\\d'], 'y'],
      ]
      const paths: Array<readonly string[]> = []
      const trie = PathTrieMap.from(pairs, (value, path) => {
        paths.push(path)
        return `${value}!`
      })
      expectTypeOf(trie).toEqualTypeOf<PathTrieMap<string>>()
      expect(sortedEntries(trie)).toEqual([
        ['/usr/bin', 'x!'],
        ['b/c/d', 'y!'],
      ])
      expect(paths).toEqual([
        ['', 'usr', 'bin'],
        ['b', 'c', 'd'],
      ])
    })

    describe('the parsed JSON of a trie', () => {
      const trie = PathTrieMap.from(
        Object.entries({ '/usr/bin': 1, '/': 2, 'root/src': 3, 'root': 4, 'C:/': 5, '.': 6 })
      )

      it('should load a trie that was saved as JSON', () => {
        const text = JSON.stringify(trie)
        const again = PathTrieMap.from(JSON.parse(text))
        expect(sortedEntries(again)).toEqual(sortedEntries(trie))
        expect(again.size).toBe(6)
        expect(again.get('/usr/bin')).toBe(1)
        expect(again.get('root/src')).toBe(3)
        expect(again.get('C:/')).toBe(5)
      })

      it('should make each value with revive, from the parsed one and its segments', () => {
        class File {
          constructor(public value: string) {}
        }
        const files = PathTrieMap.from([
          ['libs/path/src/PathTrieMap.ts', new File('wow')],
          ['/a', new File('b')],
        ])
        const paths: Array<readonly string[]> = []
        const again = PathTrieMap.from(JSON.parse(JSON.stringify(files)), (o, path) => {
          paths.push(path)
          return new File(o.value)
        })
        expectTypeOf(again).toEqualTypeOf<PathTrieMap<File>>()
        expect(sortedEntries(again)).toStrictEqual(sortedEntries(files))
        expect(again.size).toBe(2)
        expect([...paths].sort()).toEqual([
          ['', 'a'],
          ['libs', 'path', 'src', 'PathTrieMap.ts'],
        ])
      })

      it('should count the values itself, whatever the size says', () => {
        const root: TrieNode<number> = { a: Object.assign(valueNode(1), { b: valueNode(2) }), c: {} }
        const loaded = PathTrieMap.from({ root, size: 99 })
        expect(loaded.size).toBe(2)
        loaded.delete('a')
        expect(loaded.size).toBe(1)
      })

      it('should take an empty one', () => {
        expect(PathTrieMap.from({ root: {}, size: 0 }).size).toBe(0)
      })

      it('should keep a value as it is, also one that looks like a node', () => {
        const values = [{ '\0': 1 }, { x: { '\0': 1 } }, ['x'], null, undefined, 0]
        const root = Object.fromEntries(values.map(valueNode).entries()) as TrieNode<unknown>
        const loaded = PathTrieMap.from({ root, size: values.length })
        expect(loaded.size).toBe(values.length)
        for (const [i, value] of values.entries()) {
          expect(loaded.get(String(i))).toBe(value)
        }
      })

      it('should neither keep nor change what it is given', () => {
        const root: TrieNode<number> = { a: { b: valueNode(1) } }
        const loaded = PathTrieMap.from({ root, size: 1 }).set('a/b', 2).set('a/c', 3)
        expect(root).toEqual({ a: { b: { '\0': 1 } } })
        delete root.a
        expect(sortedEntries(loaded)).toEqual([
          ['a/b', 2],
          ['a/c', 3],
        ])
      })

      it('should take one of any depth', () => {
        let root = valueNode(1)
        for (let i = 0; i < 50_000; i++) {
          root = { a: root }
        }
        expect(PathTrieMap.from({ root, size: 1 }).size).toBe(1)
      })

      it('should take names that an object has as any other, and only what is its own', () => {
        const text =
          '{"root":{"__proto__":{"isAdmin":{"\\u0000":1}},"constructor":{"prototype":{"isAdmin":{"\\u0000":2}}},"a":{"__proto__":{"\\u0000":3}}},"size":3}'
        const before = [Object.prototype, Object].map(Object.getOwnPropertyDescriptors)
        const loaded = PathTrieMap.from<number>(JSON.parse(text))
        expect([...loaded.keys()].sort()).toEqual([
          '__proto__/isAdmin',
          'a/__proto__',
          'constructor/prototype/isAdmin',
        ])
        loaded.set('__proto__/x', 4).set('a/__proto__/x', 5).set('constructor/x', 6)
        expect([Object.prototype, Object].map(Object.getOwnPropertyDescriptors)).toEqual(before)
        const root = Object.create({ inherited: valueNode(1) }) as TrieNode<number>
        expect([...PathTrieMap.from({ root, size: 0 })]).toEqual([])
      })
    })

    it('should throw for a root that is not objects in objects', () => {
      const message = 'PathTrieMap.from takes { root, size } with objects in objects as root, not '
      expect(() => {
        // @ts-expect-error an object with paths as keys
        return PathTrieMap.from({ 'a/b': 1 })
      }).toThrow(new TypeError(`${message}undefined`))
      expect(() => {
        return PathTrieMap.from(JSON.parse('{"root":{"a":"b"},"size":1}'))
      }).toThrow(new TypeError(`${message}b`))
      for (const root of ['null', '{"a":null}', '{"a":{"\\u0000":1,"b":{"c":null}}}']) {
        expect(() => {
          return PathTrieMap.from(JSON.parse(`{"root":${root},"size":1}`))
        }).toThrow(new TypeError(`${message}null`))
      }
    })
  })

  describe('paths', () => {
    it.each([
      ['a/b', 'a/b', ['a', 'b']],
      ['a\\b', 'a/b', ['a', 'b']],
      ['a//b\\\\', 'a/b', ['a', 'b']],
      ['./a', 'a', ['a']],
      ['a/../b/.', 'b', ['b']],
      ['../a', '../a', ['..', 'a']],
      ['C:\\x\\', 'C:/x', ['C:', 'x']],
      ['.', '.', []],
      ['', '.', []],
      ['a/..', '.', []],
      ['/usr/bin', '/usr/bin', ['', 'usr', 'bin']],
      ['/usr//bin/', '/usr/bin', ['', 'usr', 'bin']],
      ['/', '/', ['']],
      ['//server/share', '//server/share', ['', '', 'server', 'share']],
    ])('should give %j back as %j', (path, string, segments) => {
      const trie = new PathTrieMap<number>().set(path, 1)
      expect([...trie.keys()]).toEqual([string])
      expect([...trie.keys({ array: true })]).toEqual([segments])
      expect(trie.get(path)).toBe(1)
      expect(trie.get(string)).toBe(1)
    })

    it.each([
      [['a', 'b'], 'a/b'],
      [['a/b', 'c'], 'a/b/c'],
      [['a\\', '/b'], 'a/b'],
      [['/', 'a'], '/a'],
      [['/usr', 'bin'], '/usr/bin'],
      [['C:\\', 'a'], 'C:/a'],
      [[], '.'],
    ])('should take the segments %j as %j', (segments, string) => {
      expect([...new PathTrieMap<number>().set(segments, 1).keys()]).toEqual([string])
    })

    it('should take the segments it gives back as the same path', () => {
      const trie = PathTrieMap.from(
        Object.entries({ '/usr/bin': 1, '/': 2, '.': 3, 'a': 4, '//server/share': 5, 'C:/': 6 })
      )
      for (const [segments, value] of trie.entries({ array: true })) {
        expect(trie.get(segments)).toBe(value)
      }
      for (const [path, value] of trie) {
        expect(trie.get(path)).toBe(value)
      }
      expect(trie.get(['', 'usr', 'bin'])).toBe(1)
      expect(trie.get('usr/bin')).toBeUndefined()
    })

    it('should keep a value for the current directory and one for the root', () => {
      const trie = new PathTrieMap<number>().set('.', 1).set('/', 2).set('a', 3)
      expect(trie.size).toBe(3)
      expect(trie.delete('')).toBe(true)
      expect(trie.has('.')).toBe(false)
      expect(trie.delete('/')).toBe(true)
      expect([...trie]).toEqual([['a', 3]])
    })

    it('should tell apart what is not the same path', () => {
      const paths = ['.', '/', 'a', 'A', '/a', '../a']
      const trie = PathTrieMap.from(
        paths.map((path) => {
          return [path, path] as const
        })
      )
      expect(trie.size).toBe(paths.length)
      expect(
        paths.map((path) => {
          return trie.get(path)
        })
      ).toEqual(paths)
    })

    it('should not change the segments it is given', () => {
      const segments = Object.freeze(['a/', 'b'])
      const trie = new PathTrieMap<number>().set(segments, 1)
      expect(trie.find(segments, { array: true })).toEqual([[['a', 'b'], 1]])
      expect(segments).toEqual(['a/', 'b'])
    })
  })

  it('should take any number of paths side by side', () => {
    const trie = new PathTrieMap<number>()
    for (let i = 0; i < 200_000; i++) {
      trie.set(['a', String(i)], i)
    }
    expect(trie.find('a')).toHaveLength(200_000)
  })

  describe('names that an object has', () => {
    const paths = [
      '__proto__',
      '__proto__/isAdmin',
      'constructor/isAdmin',
      'constructor/prototype/isAdmin',
      'a/__proto__/isAdmin',
      'toString/call',
      'hasOwnProperty',
    ]

    it('should change neither Object nor its prototype', () => {
      const before = [Object.prototype, Object, Object.prototype.toString].map(Object.getOwnPropertyDescriptors)
      const trie = new PathTrieMap<number>()
      for (const path of paths) {
        trie.set(path, 1)
        trie.update(path, () => {
          return 2
        })
      }
      expect({}).not.toHaveProperty('isAdmin')
      for (const path of paths) {
        expect(trie.delete(path)).toBe(true)
      }
      expect([Object.prototype, Object, Object.prototype.toString].map(Object.getOwnPropertyDescriptors)).toEqual(
        before
      )
    })

    it('should keep them as any other path', () => {
      const trie = new PathTrieMap<string>()
      for (const path of paths) {
        trie.set(path, path)
      }
      expect(trie.size).toBe(paths.length)
      expect([...trie.keys()].sort()).toEqual([...paths].sort())
      expect(
        paths.map((path) => {
          return trie.get(path)
        })
      ).toEqual(paths)
    })

    it('should find none in an empty trie, also after a clear', () => {
      const trie = PathTrieMap.from(Object.entries({ a: 1 }))
      trie.clear()
      for (const path of paths) {
        expect(trie.has(path)).toBe(false)
        expect(trie.get(path)).toBeUndefined()
        expect(trie.find(path)).toEqual([])
        expect(trie.delete(path)).toBe(false)
      }
    })

    it('should throw for a segment that is a NUL character, which would lead into a value', () => {
      const value = { secret: 1 }
      const trie = PathTrieMap.from(Object.entries({ a: value }))
      expect(() => {
        return trie.set('a/\0/__proto__/isAdmin', value)
      }).toThrow(TypeError)
      expect(() => {
        return trie.update(['a', '\0'], () => {
          return value
        })
      }).toThrow(TypeError)
      expect(() => {
        return trie.get('a/\0/secret')
      }).toThrow(TypeError)
      expect({}).not.toHaveProperty('isAdmin')
      expect(value).toEqual({ secret: 1 })
      expect(trie.size).toBe(1)
    })

    it('should throw for the key that mnemonist keeps a value under', () => {
      const { SENTINEL } = TrieMap as typeof TrieMap & { SENTINEL: string }
      expect(SENTINEL).toBe('\0')
      expect(() => {
        return new PathTrieMap<number>().set(['a', SENTINEL], 1)
      }).toThrow(TypeError)
    })
  })

  describe(PathTrieMap.prototype.get.name, () => {
    it('should return the value, and undefined for a path with none', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1 }))
      expect(trie.get('a/b')).toBe(1)
      expect(trie.get('a\\b')).toBe(1)
      expect(trie.get(['a', 'b'])).toBe(1)
      expect(trie.get('a')).toBeUndefined()
      expect(trie.get('a/b/c')).toBeUndefined()
    })
  })

  describe(PathTrieMap.prototype.set.name, () => {
    it('should set one value for all the ways to write a path', () => {
      const trie = new PathTrieMap<number>()
      expect(trie.set('a/b', 1).set('a\\b', 2).set(['a', 'b'], 3)).toBe(trie)
      expect(trie.size).toBe(1)
      expect([...trie]).toEqual([['a/b', 3]])
    })
  })

  describe(PathTrieMap.prototype.update.name, () => {
    it('should set what the function returns for the old value', () => {
      const trie = new PathTrieMap<number>()
      const addOne = (oldValue = 0) => {
        return oldValue + 1
      }
      expect(trie.update('a/b', addOne).update('a\\b', addOne).update(['a', 'b'], addOne)).toBe(trie)
      expect([...trie]).toEqual([['a/b', 3]])
    })

    it('should leave the trie as it was when the function throws', () => {
      const trie = new PathTrieMap<number>()
      expect(() => {
        trie.update('a', () => {
          throw new RangeError('no')
        })
      }).toThrow(RangeError)
      expect(trie.size).toBe(0)
      expect(trie.has('a')).toBe(false)
    })
  })

  describe(PathTrieMap.prototype.updateAll.name, () => {
    it('should replace each value by what the function returns for it and its segments', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a': 1, 'a/b': 2, '/c': 3 }))
      const updated = trie.updateAll((value, path) => {
        return `${path.join('>')}=${value}`
      })
      expectTypeOf(updated).toEqualTypeOf<PathTrieMap<string>>()
      expect(updated).toBe(trie)
      expect(updated.size).toBe(3)
      expect(sortedEntries(updated)).toEqual([
        ['/c', '>c=3'],
        ['a', 'a=1'],
        ['a/b', 'a>b=2'],
      ])
    })

    it('should not call the function for an empty trie', () => {
      const trie = new PathTrieMap<number>().updateAll(() => {
        throw new RangeError('no')
      })
      expect(trie.size).toBe(0)
    })

    it('should hand over a path that can be kept', () => {
      const paths: Array<readonly string[]> = []
      PathTrieMap.from(Object.entries({ 'a/b': 1, 'a/b/c': 2, 'd': 3 })).updateAll((_, path) => {
        return paths.push(path)
      })
      expect([...paths].sort()).toEqual([['a', 'b'], ['a', 'b', 'c'], ['d']])
    })

    it('should take a path of any depth', () => {
      const path = Array.from({ length: 10_000 }, () => {
        return 'a'
      })
      const trie = new PathTrieMap<number>().set(path, 1).updateAll((value) => {
        return value + 1
      })
      expect(trie.get(path)).toBe(2)
    })

    it('should keep the values it replaced before the function throws, and the others as they were', () => {
      const trie = PathTrieMap.from(Object.entries({ a: 1, b: 1, c: 1 }))
      let calls = 0
      expect(() => {
        trie.updateAll(() => {
          if (++calls === 2) {
            throw new RangeError('no')
          }
          return 2
        })
      }).toThrow(RangeError)
      expect([...trie.values()].sort()).toEqual([1, 1, 2])
    })
  })

  describe(PathTrieMap.prototype.delete.name, () => {
    it('should delete the path alone, and say whether there was one', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a': 1, 'a/b': 2, 'a/b/c': 3, 'a/d': 4 }))
      expect(trie.delete('a\\b')).toBe(true)
      expect(trie.delete(['a', 'b'])).toBe(false)
      expect(trie.delete('a/d/')).toBe(true)
      expect(trie.delete('x')).toBe(false)
      expect(trie.size).toBe(2)
      expect(sortedEntries(trie)).toEqual([
        ['a', 1],
        ['a/b/c', 3],
      ])
    })
  })

  describe(PathTrieMap.prototype.has.name, () => {
    it('should be true only for a path that was set', () => {
      const trie = new PathTrieMap<undefined>().set('a/b', undefined)
      expect(trie.has('a/b')).toBe(true)
      expect(trie.has('a\\b')).toBe(true)
      expect(trie.has(['a', 'b'])).toBe(true)
      expect(trie.has('a')).toBe(false)
    })
  })

  describe(PathTrieMap.prototype.clear.name, () => {
    it('should empty the trie, which can then be used again', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1 }))
      trie.clear()
      expect(trie.size).toBe(0)
      expect([...trie]).toEqual([])
      expect([...trie.set('c', 2)]).toEqual([['c', 2]])
    })
  })

  describe(PathTrieMap.prototype.find.name, () => {
    const trie = PathTrieMap.from(Object.entries({ 'a': 1, 'a/b': 2, 'ab': 3, '/a': 4, '/c/d': 5 }))

    it('should return the path and what is below it, and not what only starts with the same text', () => {
      const expected = [
        ['a', 1],
        ['a/b', 2],
      ]
      expect(trie.find('a').sort()).toEqual(expected)
      expect(trie.find('a\\').sort()).toEqual(expected)
      expect(trie.find(['a']).sort()).toEqual(expected)
      expect(trie.find('b')).toEqual([])
    })

    it('should take a path that only leads to others', () => {
      expect(trie.find('/c')).toEqual([['/c/d', 5]])
    })

    it.each(['', '.', []])('should return every entry for the current directory, written as %j', (path) => {
      expect(trie.find(path)).toHaveLength(5)
      expect(trie.find(path).sort()).toEqual([...trie.entries()].sort())
    })

    it('should return every absolute path for the root', () => {
      expect(trie.find('/').sort()).toEqual([
        ['/a', 4],
        ['/c/d', 5],
      ])
    })

    it('should return segments with the array option', () => {
      expect(trie.find('/a', { array: true })).toEqual([[['', 'a'], 4]])
      expect(trie.find('/a', { array: false })).toEqual([['/a', 4]])
      expectTypeOf(trie.find('a')).toEqualTypeOf<Array<[string, number]>>()
      expectTypeOf(trie.find('a', { array: true })).toEqualTypeOf<Array<[string[], number]>>()
      expectTypeOf(trie.find('a', { array: false })).toEqualTypeOf<Array<[string, number]>>()
    })
  })

  describe.each(['keys', 'prefixes'] as const)('%s', (method) => {
    const trie = PathTrieMap.from(Object.entries({ 'a/b': 1, '/': 2 }))

    it('should yield each path', () => {
      expect([...trie[method]()].sort()).toEqual(['/', 'a/b'])
      expectTypeOf(trie[method]()).toEqualTypeOf<IterableIterator<string>>()
    })

    it('should yield segments with the array option', () => {
      expect([...trie[method]({ array: true })].sort()).toEqual([[''], ['a', 'b']])
      expectTypeOf(trie[method]({ array: true })).toEqualTypeOf<IterableIterator<string[]>>()
    })
  })

  describe(PathTrieMap.prototype.values.name, () => {
    it('should yield each value, in the order of the keys', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 'a/b', 'a': 'a', 'c': 'c' }))
      expect([...trie.values()]).toEqual([...trie.keys()])
      expectTypeOf(trie.values()).toEqualTypeOf<IterableIterator<string>>()
    })
  })

  describe(PathTrieMap.prototype.entries.name, () => {
    const trie = PathTrieMap.from(Object.entries({ 'a/b': 1 }))

    it('should yield each path with its value', () => {
      expect([...trie.entries()]).toEqual([['a/b', 1]])
      expectTypeOf(trie.entries()).toEqualTypeOf<IterableIterator<[string, number]>>()
    })

    it('should yield segments with the array option', () => {
      expect([...trie.entries({ array: true })]).toEqual([[['a', 'b'], 1]])
      expectTypeOf(trie.entries({ array: true })).toEqualTypeOf<IterableIterator<[string[], number]>>()
    })

    it('should be typed as either for an option that is not known', () => {
      const options: { array?: boolean } = { array: true }
      expect([...trie.entries(options)]).toEqual([[['a', 'b'], 1]])
      expectTypeOf(trie.entries(options)).toEqualTypeOf<IterableIterator<[string | string[], number]>>()
    })
  })

  describe('[Symbol.iterator]', () => {
    it('should yield the entries, with paths as strings', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1 }))
      expect([...trie]).toEqual([['a/b', 1]])
      expect(new Map(trie)).toEqual(new Map([['a/b', 1]]))
      expectTypeOf([...trie]).toEqualTypeOf<Array<[string, number]>>()
    })
  })

  describe('toJSON', () => {
    it('should give the root node and the size to JSON.stringify', () => {
      const trie = PathTrieMap.from([['libs/a.ts', { value: 'wow' }]])
      expect(JSON.stringify(trie)).toBe('{"root":{"libs":{"a.ts":{"\\u0000":{"value":"wow"}}}},"size":1}')
      expect(JSON.stringify(new PathTrieMap())).toBe('{"root":{},"size":0}')
    })
  })

  describe(PathTrieMap.prototype.inspect.name, () => {
    it('should show the entries, in console.log too', () => {
      const trie = PathTrieMap.from(Object.entries({ 'a/b': 1 }))
      expect([...trie.inspect()]).toEqual([['a/b', 1]])
      expect(inspect(trie)).toContain("[ 'a/b', 1 ]")
    })
  })
})

function valueNode<V>(value: V): TrieNode<V> {
  return { '\0': value } as TrieNode<V>
}

function sortedEntries<V>(trie: PathTrieMap<V>): Array<[string, V]> {
  return [...trie].sort(([a], [b]) => {
    return a < b ? -1 : 1
  })
}
