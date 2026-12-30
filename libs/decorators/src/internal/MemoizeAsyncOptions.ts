import type { MemoizeExtendedOptions } from './MemoizeExtendedOptions'
import type { AnyAsyncFunction } from 'type-fest'
import type memoizee from 'memoizee'

/** The options of the async memoize decorator: those of memoizee for an async function, and the extended ones. */
export type MemoizeAsyncOptions = Omit<memoizee.Options<AnyAsyncFunction>, 'async' | 'promise'> &
  MemoizeExtendedOptions
