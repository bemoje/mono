import type { MemoizeExtendedOptions } from './MemoizeExtendedOptions'
import type { SomeAsyncFunction } from './SomeAsyncFunction'
import type memoizee from 'memoizee'

/** The options of `memoizeAsync`: those of memoizee for an async function, and the extended ones. */
export type MemoizeAsyncOptions = Omit<memoizee.Options<SomeAsyncFunction>, 'async' | 'promise'> &
  MemoizeExtendedOptions
