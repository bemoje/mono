import { describe } from 'vitest'
import { expect } from 'vitest'
import { getClassChain } from '../getClassChain'
import { getPrototypeChain } from '../getPrototypeChain'
import { getSuperClass } from '../getSuperClass'
import { runInNewContext } from 'node:vm'
import { test } from 'vitest'

describe('refactored class chain functions', () => {
  class A {}
  class B extends A {}
  class C extends B {}

  describe(getClassChain.name, () => {
    test('returns class chain including self', () => {
      expect(getClassChain(C, { includeSelf: true })).toStrictEqual([C, B, A, Object])
    })

    test('returns class chain excluding self (superclasses only)', () => {
      expect(getClassChain(C, { includeSelf: false })).toStrictEqual([B, A, Object])
    })

    test('defaults to excluding self', () => {
      expect(getClassChain(C)).toStrictEqual([B, A, Object])
    })

    test('works with instances', () => {
      const instance = new C()
      expect(getClassChain(instance, { includeSelf: true })).toStrictEqual([C, B, A, Object])
    })

    test('a prototype object is of its own class', () => {
      expect(getClassChain(C.prototype, { includeSelf: true })).toStrictEqual([C, B, A, Object])
    })

    test('a plain object is an Object', () => {
      expect(getClassChain({})).toStrictEqual([Object])
      expect(getClassChain({}, { includeSelf: true })).toStrictEqual([Object])
    })

    test('Object is listed once', () => {
      expect(getClassChain(Object)).toStrictEqual([Object])
      expect(getClassChain(Object, { includeSelf: true })).toStrictEqual([Object])
      expect(getClassChain(Object.prototype, { includeSelf: true })).toStrictEqual([Object])
      expect(getClassChain(Function, { includeSelf: true })).toStrictEqual([Function, Object])
    })

    test('an object without a class has an empty chain', () => {
      const bare = Object.create(null)
      expect(getClassChain(bare)).toStrictEqual([])
      expect(getClassChain(bare, { includeSelf: true })).toStrictEqual([])
      expect(getClassChain(Object.create(bare))).toStrictEqual([])
    })

    test('an own constructor property does not name the class', () => {
      class Other {}
      const liar = Object.assign(new C(), { constructor: Other })
      expect(getClassChain(liar, { includeSelf: true })).toStrictEqual([C, B, A, Object])
      expect(getClassChain({ constructor: 'a string' })).toStrictEqual([Object])
      expect(getClassChain({ constructor: A }, { includeSelf: true })).toStrictEqual([Object])
    })

    test('a constructor that is not a function is passed over', () => {
      function* generate() {}
      expect(getClassChain(generate(), { includeSelf: true })).toStrictEqual([Iterator, Object])
    })

    test('ends in the Object of the realm of the target', () => {
      const [ForeignObject, plain, ForeignA, ForeignB] = runInNewContext(
        'class A {}; class B extends A {}; [Object, {}, A, B]'
      )
      expect(getClassChain(plain, { includeSelf: true })).toStrictEqual([ForeignObject])
      expect(getClassChain(ForeignObject, { includeSelf: true })).toStrictEqual([ForeignObject])
      expect(getClassChain(new ForeignB(), { includeSelf: true })).toStrictEqual([
        ForeignB,
        ForeignA,
        ForeignObject,
      ])
    })

    test('a prototype that is not a class is not listed', () => {
      const asyncFunction = async () => {}
      expect(getClassChain(asyncFunction)).toStrictEqual([Object])
      expect(getClassChain(asyncFunction, { includeSelf: true })).toStrictEqual([asyncFunction, Object])
    })

    test('a chain that ends without an Object.prototype has no Object', () => {
      class Orphan {}
      Object.setPrototypeOf(Orphan, null)
      expect(getClassChain(Orphan)).toStrictEqual([])
      expect(getClassChain(Orphan, { includeSelf: true })).toStrictEqual([Orphan])

      class Detached {}
      Object.setPrototypeOf(Detached, Object.create(null))
      expect(getClassChain(Detached)).toStrictEqual([])
    })
  })

  describe(getSuperClass.name, () => {
    test('returns immediate superclass', () => {
      expect(getSuperClass(C)).toBe(B)
      expect(getSuperClass(B)).toBe(A)
      expect(getSuperClass(A)).toBe(Object)
    })

    test('works with instances', () => {
      const instance = new C()
      expect(getSuperClass(instance)).toBe(B)
    })
  })

  describe(getPrototypeChain.name, () => {
    test('returns prototype chain including self', () => {
      const instance = new C()
      expect(getPrototypeChain(instance, { includeSelf: true })).toStrictEqual([
        instance,
        C.prototype,
        B.prototype,
        A.prototype,
        Object.prototype,
      ])
    })

    test('returns prototype chain excluding self', () => {
      const instance = new C()
      expect(getPrototypeChain(instance, { includeSelf: false })).toStrictEqual([
        C.prototype,
        B.prototype,
        A.prototype,
        Object.prototype,
      ])
    })

    test('works with constructors', () => {
      expect(getPrototypeChain(C, { includeSelf: false })).toStrictEqual([
        B,
        A,
        Function.prototype,
        Object.prototype,
      ])
    })
  })
})
