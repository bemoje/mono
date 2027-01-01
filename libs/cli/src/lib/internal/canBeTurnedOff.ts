import type { Option } from '../../types/Option'

/** Whether `--no-<long>` is read for the option: a flag, and one that takes an implicit value in place of a list */
export function canBeTurnedOff({ type, variadic, implicitValue }: Option): boolean {
  return type === 'boolean' || (!variadic && implicitValue !== undefined)
}
