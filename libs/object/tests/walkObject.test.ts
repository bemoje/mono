import type { ObjectNode } from '../src/types/ObjectNode'
import assert from 'assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { walkObject } from '../src/walkObject'

describe(walkObject.name, () => {
  it('examples', () => {
    expect(() => {
      const leaves = [...walkObject({ a: { b: 1 }, c: [2, { d: 3 }] })].filter((node) => {
        return node.isLeaf
      })
      assert.deepStrictEqual(
        leaves.map((node) => {
          return [node.propertyPath, node.value]
        }),
        [
          ['a.b', 1],
          ['c[0]', 2],
          ['c[1].d', 3],
        ]
      )
    }).not.toThrow()
  })

  it('should give each value in depth, a holder before what it holds, and not the root', () => {
    expect(pathsOf({ a: { b: [1, { c: 2 }] }, d: 3 })).toEqual(['a', 'a.b', 'a.b[0]', 'a.b[1]', 'a.b[1].c', 'd'])
    expect(pathsOf({})).toEqual([])
  })

  it('should give the root, the holder, the key and the path of a node', () => {
    const root = { list: [{ x: 1 }] }
    const [list, item, leaf] = walkObject(root)
    expect(list).toStrictEqual({
      root,
      object: root,
      key: 'list',
      value: root.list,
      propertyPathArray: ['list'],
      propertyPath: 'list',
      isLeaf: false,
      nodeType: 'array',
    })
    expect(item).toMatchObject({ key: 0, propertyPathArray: ['list', 0], isLeaf: false, nodeType: 'object' })
    expect(item.object).toBe(root.list)
    expect(leaf).toMatchObject({ key: 'x', propertyPathArray: ['list', 0, 'x'], value: 1 })
    expect(leaf.object).toBe(root.list[0])
    expect(leaf.root).toBe(root)
  })

  it('should say of each node what its value is', () => {
    const nodeTypes = [...walkObject([1, null, undefined, 'a', () => {}, {}, [], new Date()])].map((node) => {
      return [node.nodeType, node.isLeaf]
    })
    expect(nodeTypes).toEqual([
      ['leaf', true],
      ['leaf', true],
      ['leaf', true],
      ['leaf', true],
      ['leaf', true],
      ['object', false],
      ['array', false],
      ['object', false],
    ])
  })

  it('should walk an object that is found at several places at each', () => {
    const shared = { x: 1 }
    expect(pathsOf({ a: shared, b: shared, c: [shared] })).toEqual(['a', 'a.x', 'b', 'b.x', 'c', 'c[0]', 'c[0].x'])
  })

  it('should leave out an object where it is inside itself', () => {
    const root: Record<string, unknown> = { a: 1 }
    root.self = root
    root.child = { parent: root, b: 2 }
    expect(pathsOf(root)).toEqual(['a', 'child', 'child.b'])

    const list: unknown[] = [1]
    list.push(list, 2)
    expect(pathsOf(list)).toEqual(['[0]', '[2]'])
  })

  it('should give no two values the same path', () => {
    const tricky = { 'a.b': 1, 'a': { 'b': 2, '0': 3, '[0]': 4, '': 5 }, '': 6, 'x"]': 7 }
    expect(pathsOf(tricky)).toEqual([
      '["a.b"]',
      'a',
      'a.0',
      'a.b',
      'a["[0]"]',
      'a[""]',
      '[""]',
      String.raw`["x\"]"]`,
    ])
    expect(pathsOf({ a: [1] })).toEqual(['a', 'a[0]'])
  })

  it('should start the path of a value in an array with its index', () => {
    expect(pathsOf([[1], { a: 2 }])).toEqual(['[0]', '[0][0]', '[1]', '[1].a'])
  })

  it('should give a hole of an array as undefined', () => {
    // eslint-disable-next-line no-sparse-arrays
    const nodes = [...walkObject([, 1])]
    expect(nodes).toHaveLength(2)
    expect(nodes[0]).toMatchObject({ key: 0, value: undefined, isLeaf: true })
  })

  it('should leave out symbol keys, inherited keys and keys that are not enumerable', () => {
    const object = Object.create({ inherited: 1 })
    Object.assign(object, { own: 1, [Symbol('s')]: 2 })
    Object.defineProperty(object, 'hidden', { value: 3 })
    expect(pathsOf(object)).toEqual(['own'])
  })

  it('should walk a structure of thousands of levels', () => {
    let root: object = {}
    for (let i = 0; i < 5_000; i++) {
      root = { a: root }
    }
    let count = 0
    for (const node of walkObject(root)) {
      count += node.isLeaf ? 0 : 1
    }
    expect(count).toBe(5_000)
  })

  it('should read an object only when the walk gets to it', () => {
    const root = {
      a: { b: 1 },
      get c(): number {
        return 2
      },
    }
    const walk = walkObject(root)
    expect(walk.next().value?.key).toBe('a')
    root.a.b = 5
    expect(walk.next().value?.value).toBe(5)
  })

  describe('type', () => {
    it('should type the root as it is given and the path as a string', () => {
      const root = { a: { b: 1 } }
      const walk = walkObject(root)
      expectTypeOf(walk).toEqualTypeOf<Generator<ObjectNode<{ a: { b: number } }>>>()
      for (const node of walk) {
        expectTypeOf(node.root).toEqualTypeOf<{ a: { b: number } }>()
        expectTypeOf(node.object).toEqualTypeOf<object>()
        expectTypeOf(node.key).toEqualTypeOf<string | number>()
        expectTypeOf(node.value).toEqualTypeOf<unknown>()
        expectTypeOf(node.propertyPath).toEqualTypeOf<string>()
        expectTypeOf(node.propertyPathArray).toEqualTypeOf<readonly (string | number)[]>()
        expectTypeOf(node.isLeaf).toEqualTypeOf<boolean>()
        expectTypeOf(node.nodeType).toEqualTypeOf<'object' | 'array' | 'leaf'>()
      }
    })

    it('should not compile for a primitive', () => {
      // @ts-expect-error a string
      expect(pathsOf('ab')).toEqual(['0', '1'])
    })
  })
})

function pathsOf(root: object): string[] {
  return Array.from(walkObject(root), (node) => {
    return node.propertyPath
  })
}
