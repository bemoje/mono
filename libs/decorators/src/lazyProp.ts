import { isFunction } from 'es-toolkit/predicate/isFunction'
import { memoizeSync } from './memoizeSync'

/**
 * Decorator to memoize a method or getter accessor property, for each instance.
 */
export function lazyProp(target: object, key: string, descriptor: PropertyDescriptor): PropertyDescriptor

/**
 * Decorator to memoize a method or getter accessor property, for each instance, until the value is of the given age.
 * @throws a RangeError for any other `maxAge`
 */
export function lazyProp(
  /** In ms or as a text ('10 min'), from 1 ms to 2147483647 ms (24.8 days). */
  maxAge: number | string
): (target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor

//
export function lazyProp(
  targetOrMaxAge: object | number | string,
  key?: string,
  descriptor?: PropertyDescriptor
): PropertyDescriptor | ((target: object, key: string, descriptor: PropertyDescriptor) => PropertyDescriptor) {
  return typeof targetOrMaxAge === 'number' || typeof targetOrMaxAge === 'string'
    ? createMemberDecorator(memoizeSync(targetOrMaxAge))
    : createMemberDecorator(memoizeSync())(targetOrMaxAge, key!, descriptor!)
}

function createMemberDecorator(memoize: ReturnType<typeof memoizeSync>) {
  return function (target: object, key: string, descriptor: PropertyDescriptor): PropertyDescriptor {
    const { get, value } = descriptor
    if (isFunction(get)) {
      descriptor.get = memoize(target, key, { value: get }).value
      return descriptor
    }
    if (isFunction(value)) {
      return memoize(target, key, descriptor)
    }
    throw new TypeError('neither "get" nor "value" are functions')
  }
}
