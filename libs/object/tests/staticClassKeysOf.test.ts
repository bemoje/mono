import type { StaticClassKeyof } from '../src/types/StaticClassKeyof'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { staticClassKeysOf } from '../src/staticClassKeysOf'

const SYMBOL: unique symbol = Symbol('s')

describe(staticClassKeysOf.name, () => {
  it('examples', () => {
    expect(() => {
      class Shape {
        static sides = 0
        static make() {}
        area() {}
      }
      assert.deepStrictEqual(staticClassKeysOf(Shape), ['make', 'sides'])
    }).not.toThrow()
  })

  it('should give none for a class with no statics', () => {
    class Empty {}
    const keys = staticClassKeysOf(Empty)
    expect(keys).toEqual([])
    expectTypeOf(keys).toEqualTypeOf<never[]>()
  })

  it('should keep a static that the class declares under a built-in name', () => {
    class Fields {
      static name = 'x'
      static length = 'y'
      static caller = 'z'
    }
    expect(staticClassKeysOf(Fields)).toEqual(['length', 'name', 'caller'])
    expectTypeOf(staticClassKeysOf(Fields)).toEqualTypeOf<('name' | 'length' | 'caller')[]>()
    class Members {
      static get length() {
        return 1
      }
      static name() {}
    }
    expect(staticClassKeysOf(Members)).toEqual(['length', 'name'])
  })

  it('should tell a static under a built-in name from the built-in one of a frozen class too', () => {
    class Members {
      static name() {}
      static get length() {
        return 1
      }
      static caller = 'z'
    }
    class Plain {
      static a = 1
    }
    Object.freeze(Members)
    expect(staticClassKeysOf(Members)).toEqual(['length', 'name', 'caller'])
    const keys = staticClassKeysOf(Object.freeze(Plain))
    expect(keys).toEqual(['a'])
    expectTypeOf(keys).toEqualTypeOf<'a'[]>()
  })

  it('should leave out arguments and caller of a function that is not strict', () => {
    const sloppy = new Function('this.a = 1') as unknown as new () => object
    expect(Object.getOwnPropertyNames(sloppy)).toContain('caller')
    expect(staticClassKeysOf(sloppy)).toEqual([])
  })

  it('should take an abstract class', () => {
    abstract class Base {
      static a = 1
    }
    const keys = staticClassKeysOf(Base)
    expect(keys).toEqual(['a'])
    expectTypeOf(keys).toEqualTypeOf<'a'[]>()
  })

  it('should give a number key as its string, and no symbol key', () => {
    class Mixed {
      static 1 = 'one'
      static [SYMBOL] = 'x'
    }
    const keys = staticClassKeysOf(Mixed)
    expect(keys).toEqual(['1'])
    expectTypeOf(keys).toEqualTypeOf<'1'[]>()
    expectTypeOf<StaticClassKeyof<typeof Mixed>>().toEqualTypeOf<'1'>()
  })

  it('should not give an inherited static, which the type cannot tell', () => {
    class Parent {
      static a = 1
    }
    class Child extends Parent {
      static b = 1
    }
    const keys = staticClassKeysOf(Child)
    expect(keys).toEqual(['b'])
    expectTypeOf(keys).toEqualTypeOf<('a' | 'b')[]>()
  })

  it('should give a protected static, which the type leaves out', () => {
    class Guarded {
      static a = 1
      protected static b = 1
    }
    const keys = staticClassKeysOf(Guarded)
    expect(keys).toEqual(['a', 'b'])
    expectTypeOf(keys).toEqualTypeOf<'a'[]>()
  })

  it('should not compile for what is no class', () => {
    // @ts-expect-error an object
    expect(staticClassKeysOf({ a: 1 })).toEqual(['a'])
  })
})
