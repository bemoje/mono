import type { From } from './From'
import type { UnformattedIndexSignature } from './UnformattedIndexSignature'

/** The formatter of the values of every key that has none of its own. */
export type DefaultToStringFormatter<T extends UnformattedIndexSignature, K extends keyof T = keyof T> = {
  format: From<T[K]>
}
