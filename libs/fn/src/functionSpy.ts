import type { AnyFunction } from 'type-fest'
import type { FunctionSpyOptions } from './types/FunctionSpyOptions'
import type { IFunctionSpyStrategy } from './types/IFunctionSpyStrategy'
import type { IgnorePredicate } from './types/IgnorePredicate'
import { setNameAndLength } from './setNameAndLength'

// What an async function says it is. An async generator function says 'AsyncGeneratorFunction': what it returns is a
// generator, not a promise.
const ASYNC_FUNCTION = '[object AsyncFunction]'

/**
 * Wraps a function so that the given @see IFunctionSpyStrategy will be applied.
 * @param func The function to wrap.
 * @param spy The strategy to apply.
 * @param options Options.
 */
export function functionSpy<T, Data, F extends AnyFunction = AnyFunction>(
  func: F,
  spy: IFunctionSpyStrategy<T, Data>,
  options: FunctionSpyOptions<T, Data> = {}
): Spied<T, F> {
  const wrap = wrapperFor(func, options.async)
  // A strategy returns what it is given, by its type: so does the wrapper
  return wrap(func, spy, options) as Spied<T, F>
}

/** The function that is wrapped, called on a `this` that both it and the strategy take. */
type Spied<T, F extends AnyFunction> = (this: T & ThisParameterType<F>, ...args: Parameters<F>) => ReturnType<F>

function wrapperFor(func: AnyFunction, isAsync?: boolean) {
  if (isAsync === false) {
    return wrapSync
  }
  return isAsync || Object.prototype.toString.call(func) === ASYNC_FUNCTION ? wrapAsync : wrapMaybeAsync
}

function wrapMaybeAsync<T, Data>(
  func: AnyFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
): AnyFunction {
  const ignore = options.ignore
  if (ignore && ignore(func, spy)) {
    return func
  }
  return setNameAndLength(func, function (this: T, ...args: any[]) {
    if (ignore && ignore(func, spy, this)) {
      return func.apply(this, args)
    }
    const data = spy.onInvoke(this, args)
    const retval = func.apply(this, args)
    return retval instanceof Promise
      ? retval.then((retval) => {
          return spy.onReturn(data, retval)
        })
      : spy.onReturn(data, retval)
  })
}

function wrapSync<T, Data>(
  func: AnyFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
): AnyFunction {
  const ignore = options.ignore
  if (ignore && ignore(func, spy)) {
    return func
  }
  return setNameAndLength(func, function (this: T, ...args: any[]) {
    if (ignore && ignore(func, spy, this)) {
      return func.apply(this, args)
    }
    const data = spy.onInvoke(this, args)
    const retval = func.apply(this, args)
    return spy.onReturn(data, retval)
  })
}

function wrapAsync<T, Data>(
  func: AnyFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
): AnyFunction {
  const ignore = options.ignore
  if (ignore && ignore(func, spy)) {
    return func
  }
  return setNameAndLength(func, async function (this: T, ...args: any[]) {
    if (ignore && ignore(func, spy, this)) {
      return await func.apply(this, args)
    }
    const data = spy.onInvoke(this, args)
    const retval = await func.apply(this, args)
    return spy.onReturn(data, retval)
  })
}
