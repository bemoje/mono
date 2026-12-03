import type { AnyFunction } from '@bemoje/types/AnyFunction'
import type { AnyGetter } from '@bemoje/types/AnyGetter'
import type { AnySetter } from '@bemoje/types/AnySetter'
import type { IProfilerFactory } from '../ProfilerFactory/IProfilerFactory'
import type { TFunction } from '@bemoje/types/TFunction'
import type { WrapMethodsStrategy } from '@bemoje/fn/WrapMethodsStrategy'
import { profilerWrap } from '../FunctionProfiler/profilerWrap'

/**
 * Strategy for wrapping object methods with profiling capabilities using the Strategy pattern.
 */
export class ProfilerWrapMethodsStrategy<Target extends object> implements WrapMethodsStrategy<Target> {
  readonly profilerFactory: IProfilerFactory<Target>
  readonly ignoreKeys: Set<string | symbol>

  constructor(profilerFactory: IProfilerFactory<Target>, ignoreKeys?: Iterable<string | symbol>) {
    this.profilerFactory = profilerFactory
    this.ignoreKeys = new Set(ignoreKeys)
  }

  filter<T extends Target>(target: T, key: string | symbol): boolean {
    if (key === 'constructor') {
      return false
    }
    if (this.ignoreKeys.has(key)) {
      return false
    }
    return true
  }

  onMethod<T extends Target>(target: T, key: string | symbol, method: AnyFunction) {
    return profilerWrap(method as TFunction, this.profilerFactory.createProfiler(key, 'method'))
  }

  onGetter<T extends Target>(target: T, key: string | symbol, getter: AnyGetter) {
    return profilerWrap(getter, this.profilerFactory.createProfiler(key, 'get')) as AnyGetter
  }

  onSetter<T extends Target>(target: T, key: string | symbol, setter: AnySetter) {
    return profilerWrap(setter, this.profilerFactory.createProfiler(key, 'set')) as AnySetter
  }
}
