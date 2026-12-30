import type { MemoizeExtendedOptions } from './MemoizeExtendedOptions'
import type { AnyFunction } from 'type-fest'
import type memoizee from 'memoizee'

/**
 * The options of the sync memoize decorator: those of memoizee for a synchronous function, and the extended ones.
 */
export type MemoizeSyncOptions = Omit<memoizee.Options<AnyFunction>, 'async' | 'promise'> & MemoizeExtendedOptions
