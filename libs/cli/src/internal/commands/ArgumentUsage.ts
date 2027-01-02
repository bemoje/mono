import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'
import type { RequiredArgumentUsage } from './RequiredArgumentUsage'
import type { RequiredVariadicArgumentUsage } from './RequiredVariadicArgumentUsage'

/** How an argument is declared: `<file>`, `[file]`, `<files...>` or `[files...]`. */
export type ArgumentUsage =
  RequiredVariadicArgumentUsage | OptionalVariadicArgumentUsage | RequiredArgumentUsage | OptionalArgumentUsage
