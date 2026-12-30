import type { Constructor } from 'type-fest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getClassChain } from '../src/getClassChain'
import { inherits } from 'node:util'
import { it } from 'vitest'
import { runInNewContext } from 'node:vm'

describe(getClassChain.name, () => {
  class A {}
  class B extends A {}
  class C extends B {}

  it('should give the superclasses of a class, a prototype and an instance', () => {
    for (const target of [C, C.prototype, new C()]) {
      expect(getClassChain(target)).toStrictEqual([B, A, Object])
      expect(getClassChain(target, { includeSelf: false })).toStrictEqual([B, A, Object])
    }
    expect(getClassChain(A)).toStrictEqual([Object])
  })

  it('should give the class itself first with includeSelf', () => {
    for (const target of [C, C.prototype, new C()]) {
      expect(getClassChain(target, { includeSelf: true })).toStrictEqual([C, B, A, Object])
    }
  })

  it('should leave Object out of its own chain', () => {
    for (const target of [Object, Object.prototype, {}]) {
      expect(getClassChain(target)).toStrictEqual([])
      expect(getClassChain(target, { includeSelf: true })).toStrictEqual([Object])
    }
  })

  it('should be empty for an object without a class', () => {
    const bare = Object.create(null)
    expect(getClassChain(bare)).toStrictEqual([])
    expect(getClassChain(bare, { includeSelf: true })).toStrictEqual([])
    expect(getClassChain(Object.create(bare))).toStrictEqual([])
  })

  it('should not take the class from an own constructor property', () => {
    class Other {}
    const liar = Object.assign(new C(), { constructor: Other })
    expect(getClassChain(liar, { includeSelf: true })).toStrictEqual([C, B, A, Object])
    expect(getClassChain({ constructor: A }, { includeSelf: true })).toStrictEqual([Object])
  })

  it('should pass over a constructor that is not a function', () => {
    function* generate() {}
    expect(getClassChain(generate(), { includeSelf: true })).toStrictEqual([Iterator, Object])
  })

  it('should end in the Object of the realm of the target', () => {
    const [ForeignObject, plain, ForeignA, ForeignB] = runInNewContext(
      'class A {}; class B extends A {}; [Object, {}, A, B]'
    )
    expect(getClassChain(plain, { includeSelf: true })).toStrictEqual([ForeignObject])
    expect(getClassChain(ForeignObject)).toStrictEqual([])
    expect(getClassChain(new ForeignB(), { includeSelf: true })).toStrictEqual([ForeignB, ForeignA, ForeignObject])
  })

  it('should take a function that is no class as an instance of Function', () => {
    const arrow = () => {}
    expect(getClassChain(arrow, { includeSelf: true })).toStrictEqual([Function, Object])
    expect(getClassChain(Function, { includeSelf: true })).toStrictEqual([Function, Object])
    expect(getClassChain(Function.prototype)).toStrictEqual([Object])

    const [AsyncFunction, ...rest] = getClassChain(async () => {}, { includeSelf: true })
    expect(AsyncFunction.name).toBe('AsyncFunction')
    expect(rest).toStrictEqual([Function, Object])
  })

  it('should take a generator function, which has a prototype but is no class, as an instance', () => {
    const generators = [function* () {}, async function* () {}]
    const chains = generators.map((generator) => {
      return getClassChain(generator, { includeSelf: true })
    })
    expect(
      chains.map(([Class]) => {
        return Class.name
      })
    ).toEqual(['GeneratorFunction', 'AsyncGeneratorFunction'])
    for (const [, ...superClasses] of chains) {
      expect(superClasses).toStrictEqual([Function, Object])
    }
  })

  it('should not call the class', () => {
    class Unmakable {
      constructor() {
        throw new Error('called')
      }
    }
    expect(getClassChain(Unmakable, { includeSelf: true })).toStrictEqual([Unmakable, Object])
  })

  it('should have no Object for a class that extends null', () => {
    class Rootless extends null {}
    expect(getClassChain(Rootless)).toStrictEqual([])
    expect(getClassChain(Rootless, { includeSelf: true })).toStrictEqual([Rootless])
  })

  it('should find a superclass that was given with util.inherits', () => {
    function Parent() {}
    function Child() {}
    inherits(Child, Parent)
    expect(getClassChain(Child)).toStrictEqual([Parent, Object])
    expect(getClassChain(Object.create(Child.prototype))).toStrictEqual([Parent, Object])
  })

  it('should be typed as classes that can be constructed', () => {
    const [SuperClass] = getClassChain(C)
    expectTypeOf(getClassChain(C)).toEqualTypeOf<Constructor<object>[]>()
    expect(new SuperClass()).toBeInstanceOf(B)
  })
})
