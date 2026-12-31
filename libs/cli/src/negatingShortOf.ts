import type { Option } from './types/Option'

const LOWERCASE_LETTER = /^[a-z]$/

/**
 * The short flag that turns a flag off, with `negate`: the uppercase of its lowercase short flag, as of
 * `-i, --interactive`. Nothing for an option without `negate` or a lowercase short flag, or that takes a value.
 */
export function negatingShortOf({ type, negate, short = '' }: Option): string | undefined {
  return type === 'boolean' && negate && LOWERCASE_LETTER.test(short) ? short.toUpperCase() : undefined
}
