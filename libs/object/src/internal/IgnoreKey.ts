import type { ignoreKeys } from './ignoreKeys'

/** A key always present in any class object. */
export type IgnoreKey = (typeof ignoreKeys)[number]
