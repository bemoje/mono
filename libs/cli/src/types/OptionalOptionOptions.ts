import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/**
 * Optional string option with default. Usage: `-o, --output [path]`. With an `implicitValue`, it may be given without
 * a value (`--output`), and then has that one.
 */
export type OptionalOptionOptions = ExtendAddOptionOptionsBase<{
  defaultValue?: string
  defaultValueDescription?: string
  implicitValue?: string
}>
