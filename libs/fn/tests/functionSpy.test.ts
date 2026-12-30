import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { functionSpy } from '../src/functionSpy'
import { it } from 'vitest'
import { vitest } from 'vitest'

describe(functionSpy.name, () => {
  const data = {}
  const spyStrategy = {
    onInvoke: vitest.fn((_thisContext: unknown, _args: unknown[]): object => {
      return data
    }),
    // Typed as the function it mocks: the type of a mock does not keep the type parameter
    onReturn: vitest.fn(<Ret>(data: object, retval: Ret): Ret => {
      return retval
    }) as <Ret>(data: object, retval: Ret) => Ret,
  }

  beforeEach(() => {
    vitest.clearAllMocks()
  })

  it('should wrap a sync function with the provided spy strategy', () => {
    const originalFunc = vitest.fn((n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy)
    expect(wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  it('should wrap an async function with the provided spy strategy', async () => {
    const originalFunc = vitest.fn(async (n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy)
    expect(await wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  it('should wrap a known sync function with the provided spy strategy', () => {
    const originalFunc = vitest.fn((n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: false })
    expect(wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  it('should wrap a known async function with the provided spy strategy', async () => {
    const originalFunc = vitest.fn(async (n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: true })
    expect(await wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  it('should not wrap a function if the provided ignore predicate returns true when called with 2 arguments', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 2
    })
    const originalFunc = vitest.fn()
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { ignore: ignorePredicate })
    expect(wrappedFunc).toBe(originalFunc)
  })

  it('should ignore function calls if the provided ignore predicate returns true when called with 3 arguments', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 3
    })
    const originalFunc = vitest.fn()
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { ignore: ignorePredicate })
    expect(wrappedFunc).not.toBe(originalFunc)
    wrappedFunc()
    expect(ignorePredicate).toHaveBeenCalledWith(originalFunc, spyStrategy)
    expect(originalFunc).toHaveBeenCalled()
    expect(spyStrategy.onInvoke).not.toHaveBeenCalled()
    expect(spyStrategy.onReturn).not.toHaveBeenCalled()
  })

  it('should not ignore function calls if the provided ignore predicate always returns false', () => {
    const ignorePredicate = vitest.fn(() => {
      return false
    })
    const originalFunc = vitest.fn((n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { ignore: ignorePredicate })
    expect(wrappedFunc).not.toBe(originalFunc)
    expect(wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  // wrapSync ignore branches
  it('should return original sync function when ignore(2 args) returns true with async:false', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 2
    })
    const originalFunc = vitest.fn()
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: false, ignore: ignorePredicate })
    expect(wrappedFunc).toBe(originalFunc)
  })

  it('should skip spy for sync when ignore(3 args) returns true with async:false', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 3
    })
    const originalFunc = vitest.fn((n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: false, ignore: ignorePredicate })
    expect(wrappedFunc).not.toBe(originalFunc)
    expect(wrappedFunc(1)).toBe(2)
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onInvoke).not.toHaveBeenCalled()
    expect(spyStrategy.onReturn).not.toHaveBeenCalled()
  })

  // wrapAsync ignore branches
  it('should return original async function when ignore(2 args) returns true with async:true', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 2
    })
    const originalFunc = vitest.fn(async () => {})
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: true, ignore: ignorePredicate })
    expect(wrappedFunc).toBe(originalFunc)
  })

  it('should skip spy for async when ignore(3 args) returns true with async:true', async () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 3
    })
    const originalFunc = vitest.fn(async (n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { async: true, ignore: ignorePredicate })
    expect(wrappedFunc).not.toBe(originalFunc)
    expect(await wrappedFunc(1)).toBe(2)
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onInvoke).not.toHaveBeenCalled()
    expect(spyStrategy.onReturn).not.toHaveBeenCalled()
  })

  // wrapMaybeAsync: sync function returning promise
  it('should handle sync function that returns a promise (maybeAsync path)', async () => {
    const originalFunc = vitest.fn((n: number) => {
      return Promise.resolve(n + 1)
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy)
    expect(await wrappedFunc(1)).toBe(2)
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
    expect(spyStrategy.onReturn).toHaveBeenCalledWith(data, 2)
  })

  it('should see by itself that a function is async, and wrap it in an async function', async () => {
    const tagOf = (func: unknown) => {
      return Object.prototype.toString.call(func)
    }
    const declared = functionSpy(async function (n: number) {
      return n + 1
    }, spyStrategy)
    const arrow = functionSpy(async (n: number) => {
      return n + 2
    }, spyStrategy)
    expect(tagOf(declared)).toBe('[object AsyncFunction]')
    expect(tagOf(arrow)).toBe('[object AsyncFunction]')
    expect(await declared(1)).toBe(2)
    expect(await arrow(1)).toBe(3)
    // A function that is not async is not wrapped in one, also when it returns a promise
    expect(
      tagOf(
        functionSpy((n: number) => {
          return Promise.resolve(n)
        }, spyStrategy)
      )
    ).toBe('[object Function]')
  })

  it('should give back the generator of an async generator function, not a promise of it', async () => {
    const wrappedFunc = functionSpy(async function* (n: number) {
      yield n
      yield n + 1
    }, spyStrategy)
    const yielded: number[] = []
    for await (const value of wrappedFunc(1)) {
      yielded.push(value)
    }
    expect(yielded).toEqual([1, 2])
    expect(spyStrategy.onInvoke).toHaveBeenCalledWith(undefined, [1])
  })

  // wrapMaybeAsync: ignore(3 args) path
  it('should skip spy for maybeAsync when ignore(3 args) returns true', () => {
    const ignorePredicate = vitest.fn((...args: unknown[]) => {
      return args.length === 3
    })
    const originalFunc = vitest.fn((n: number) => {
      return n + 1
    })
    const wrappedFunc = functionSpy(originalFunc, spyStrategy, { ignore: ignorePredicate })
    expect(wrappedFunc).not.toBe(originalFunc)
    wrappedFunc(1)
    expect(originalFunc).toHaveBeenCalledWith(1)
    expect(spyStrategy.onInvoke).not.toHaveBeenCalled()
  })

  it('should be typed as the function that is wrapped', () => {
    const wrapped = functionSpy((n: number, text?: string) => {
      return `${n}${text}`
    }, spyStrategy)
    expectTypeOf(wrapped).parameters.toEqualTypeOf<[n: number, text?: string]>()
    expectTypeOf(wrapped).returns.toBeString()

    const wrappedAsync = functionSpy(async (n: number) => {
      return n
    }, spyStrategy)
    expectTypeOf(wrappedAsync).returns.toEqualTypeOf<Promise<number>>()

    const wrappedMethod = functionSpy(function (this: { factor: number }, n: number) {
      return this.factor * n
    }, spyStrategy)
    expectTypeOf(wrappedMethod).thisParameter.toEqualTypeOf<{ factor: number }>()
    expect(wrappedMethod.call({ factor: 2 }, 3)).toBe(6)

    // @ts-expect-error a class is no function to call
    functionSpy(Date as new () => Date, spyStrategy)
  })
})
