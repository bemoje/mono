import type { From } from './From'
import type { UnformattedIndexSignature } from './UnformattedIndexSignature'

/** A formatter of the values of one key. */
export type ToStringFormatter<T extends UnformattedIndexSignature, K extends keyof T = keyof T> = {
  key: K
  format: From<T[K]>
}
