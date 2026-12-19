import { FunctionProfiler } from './internal/FunctionProfiler/FunctionProfiler'
import type { FunctionProfilerResult } from './internal/FunctionProfiler/FunctionProfilerResult'
import type { FunctionPrototype } from '@bemoje/types/FunctionPrototype'
import type { InspectOptions } from 'util'
import { ModuleMethodProfilerFactory } from './internal/ProfilerFactory/ModuleMethodProfilerFactory'
import { ProfilerWrapMethodsStrategy } from './internal/ProfilerWrapMethodsStrategy/ProfilerWrapMethodsStrategy'
import { PrototypeMethodProfilerFactory } from './internal/ProfilerFactory/PrototypeMethodProfilerFactory'
import { StandaloneFunctionIdentifier } from './internal/FunctionIdentifier/StandaloneFunctionIdentifier'
import { StaticMethodProfilerFactory } from './internal/ProfilerFactory/StaticMethodProfilerFactory'
import type { TFunction } from '@bemoje/types/TFunction'
import { TableFormatter } from '@bemoje/terminal/TableFormatter'
import { inspect } from 'util'
import { isFunction } from 'es-toolkit/predicate'
import { profilerState } from './internal/profilerState'
import { profilerWrap } from './internal/FunctionProfiler/profilerWrap'
import { setName } from '@bemoje/fn/setName'
import { wrapMethods } from '@bemoje/fn/wrapMethods'

/**
 * A utility class for profiling functions, classes, and modules to measure execution time and other performance metrics.
 *
 * @remarks
 * The Profiler provides various static methods to wrap functions, classes, and modules with profiling functionality.
 * This allows for detailed performance monitoring, including metrics like total execution time, average execution time,
 * minimum and maximum execution times, and call counts.
 *
 * Profiling can be enabled or disabled globally using the `enabled` static property.
 */
export class Profiler {
  static get enabled(): boolean {
    return profilerState.enabled
  }

  static set enabled(value: boolean) {
    profilerState.enabled = value
  }

  static get data() {
    return FunctionProfiler.instances.slice()
  }

  /**
   * Class profiling
   */
  static class<T extends FunctionPrototype & { profiler?: ProfilerClassOptions }>(
    target: T,
    options?: ProfilerClassOptions
  ): T

  /**
   * Class profiling decorator
   */
  static class<T extends FunctionPrototype & { profiler?: ProfilerClassOptions }>(
    options: ProfilerClassOptions
  ): (target: T) => T

  /**
   *
   */
  static class<T extends FunctionPrototype & { profiler?: ProfilerClassOptions }>(
    targetOrOptions: T | ProfilerClassOptions,
    options?: ProfilerClassOptions
  ) {
    if (isFunction(targetOrOptions)) {
      const target = targetOrOptions
      Profiler.classStatic(target, options?.ignoreStaticKeys)
      Profiler.classPrototype(target, options?.ignorePrototypeKeys)
      return target
    } else {
      return (target: T) => {
        return Profiler.class(target, targetOrOptions as ProfilerClassOptions | undefined)
      }
    }
  }

  static classStatic<T extends FunctionPrototype & { profiler?: ProfilerClassOptions }>(
    target: T,
    ignoreKeys?: Iterable<string | symbol>
  ) {
    if (Profiler.enabled) {
      wrapMethods(
        target,
        new ProfilerWrapMethodsStrategy(new StaticMethodProfilerFactory(target), [
          ...(ignoreKeys ?? []),
          ...(target.profiler?.ignoreStaticKeys ?? []),
        ])
      )
    }
    return target
  }

  static classPrototype<T extends FunctionPrototype & { profiler?: ProfilerClassOptions }>(
    target: T,
    ignoreKeys?: Iterable<string | symbol>
  ) {
    if (Profiler.enabled) {
      wrapMethods(
        target.prototype,
        new ProfilerWrapMethodsStrategy(new PrototypeMethodProfilerFactory(target.prototype), [
          ...(ignoreKeys ?? []),
          ...(target.profiler?.ignorePrototypeKeys ?? []),
        ])
      )
    }
    return target
  }

  static module<T extends object>(target: T, moduleName: string, ignoreKeys?: Iterable<string | symbol>) {
    if (Profiler.enabled) {
      wrapMethods(
        target,
        new ProfilerWrapMethodsStrategy(new ModuleMethodProfilerFactory(moduleName, target), ignoreKeys)
      )
    }
    return target
  }

  static fn<T extends TFunction>(func: T): T
  static fn<T extends TFunction>(name: string, func: T): T
  static fn<T extends TFunction>(nameOrFunc: T, maybeFunc?: T) {
    const func: T = isFunction(nameOrFunc) ? nameOrFunc : setName(nameOrFunc, maybeFunc as T)
    if (!func.name) {
      throw new Error(`Function must have a name:\n${func.toString()}`)
    }
    return Profiler.enabled
      ? profilerWrap(func, new FunctionProfiler(new StandaloneFunctionIdentifier(func)))
      : func
  }

  static getResults(options?: GetProfilerResultsOptions): ProfilerResultReadableEntry[] {
    const results: ProfilerResultReadableEntry[] = Profiler.data.map((profiler) => {
      return [profiler.id.name, profiler.getResult()]
    })

    const sortkey1 = options?.sortBy ?? ('calls' as keyof FunctionProfilerResult)
    const sortValue1 = (entry: ProfilerResultReadableEntry) => {
      return entry[1][sortkey1] ?? -1
    }

    const sortKey2: keyof FunctionProfilerResult = sortkey1 === 'calls' ? 'totalTimeUs' : 'calls'
    const sortValue2 = (entry: ProfilerResultReadableEntry) => {
      return entry[1][sortKey2] ?? -1
    }

    return results.sort((a: ProfilerResultReadableEntry, b: ProfilerResultReadableEntry) => {
      const comparision = sortValue1(a) - sortValue1(b)
      return comparision === 0 ? sortValue2(a) - sortValue2(b) : comparision
    })
  }

  static printResults(options?: PrintProfilerResultsOptions) {
    let entries = this.getResults(options)
    if (options?.update) {
      entries = options.update(entries)
    }

    const headers = ['Execution time (microseconds)', 'calls', 'total', 'avg', 'min', 'max']
    const rows = entries.map(([method, stats]) => {
      return [method, stats.calls, stats.totalTimeUs, stats.avgTimeUs, stats.minTimeUs, stats.maxTimeUs]
    })
    const table = [headers, ...rows] as (string | number)[][]

    const formatter = new TableFormatter(table, {
      color: !options?.noColor,
      grayOutRow: (row) => {
        return row[1] === 0
      },
    })

    console.log()
    formatter.formattedLines.forEach((line) => {
      return console.log(line)
    })
    console.log()
  }

  static [inspect.custom](depth?: number, options: InspectOptions = {}) {
    options.compact = true
    return Object.fromEntries(this.getResults())
  }

  static toJSON() {
    return this.getResults()
  }
}

type ProfilerClassOptions = {
  ignoreStaticKeys?: Iterable<string | symbol>
  ignorePrototypeKeys?: Iterable<string | symbol>
}

type GetProfilerResultsOptions = { sortBy?: keyof FunctionProfilerResult }

type PrintProfilerResultsOptions = {
  sortBy?: keyof FunctionProfilerResult
  update?: (entries: ProfilerResultReadableEntry[]) => ProfilerResultReadableEntry[]
  noColor?: boolean
}

type ProfilerResultReadableEntry = [string, FunctionProfilerResult]
