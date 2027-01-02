import type { Option } from '../../types/Option'

/**
 * Whether `--no-<long>` turns an option off. It does for a flag, and for an option with an implicit value that does not
 * take a list.
 */
export function canBeTurnedOff({ type, variadic, implicitValue }: Option): boolean {
  return type === 'boolean' || (!variadic && implicitValue !== undefined)
}
