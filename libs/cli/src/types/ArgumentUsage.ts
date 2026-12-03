import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'
import type { RequiredArgumentUsage } from './RequiredArgumentUsage'
import type { RequiredVariadicArgumentUsage } from './RequiredVariadicArgumentUsage'

/** Union of all argument usage pattern types */
export type ArgumentUsage =
  RequiredVariadicArgumentUsage | OptionalVariadicArgumentUsage | RequiredArgumentUsage | OptionalArgumentUsage
