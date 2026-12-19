import { FunctionProfiler } from './FunctionProfiler'
import type { TFunction } from '@bemoje/types/TFunction'
import { functionSpy } from '@bemoje/fn/functionSpy'
import { profilerState } from '../profilerState'

/**
 * Wraps a function with a @see FunctionProfiler.
 */
export function profilerWrap<T extends object>(func: TFunction, profiler: FunctionProfiler<T>) {
  const ignore = () => {
    return !profilerState.enabled
  }
  return profiler.id.type === 'get' || profiler.id.type === 'set'
    ? functionSpy(func, profiler, { ignore, async: false })
    : functionSpy(func, profiler, { ignore })
}
