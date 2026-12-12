import type { AnyAsyncFunction } from '@bemoje/types/AnyAsyncFunction'
import type { FunctionSpyOptions } from './types/FunctionSpyOptions'
import type { IFunctionSpyStrategy } from './types/IFunctionSpyStrategy'
import type { IgnorePredicate } from './types/IgnorePredicate'
import type { TFunction } from '@bemoje/types/TFunction'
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
export function functionSpy<T, Data>(
  func: TFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: FunctionSpyOptions<T, Data> = {}
) {
  if (options.async === false) {
    return wrapSync(func, spy, options)
  } else if (options.async || Object.prototype.toString.call(func) === ASYNC_FUNCTION) {
    return wrapAsync(func, spy, options)
  } else {
    return wrapMaybeAsync(func, spy, options)
  }
}

function wrapMaybeAsync<T, Data>(
  func: TFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
) {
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
  func: TFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
) {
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
  func: AnyAsyncFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  options: { ignore?: IgnorePredicate<T, Data> } = {}
) {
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
