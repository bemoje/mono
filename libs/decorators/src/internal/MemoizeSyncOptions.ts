import type { MemoizeExtendedOptions } from './MemoizeExtendedOptions'
import type { SomeSyncFunction } from './SomeSyncFunction'
import type memoizee from 'memoizee'

/** The options of `memoizeSync`: those of memoizee for a synchronous function, and the extended ones. */
export type MemoizeSyncOptions = Omit<memoizee.Options<SomeSyncFunction>, 'async' | 'promise'> &
  MemoizeExtendedOptions
