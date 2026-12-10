import type { Option } from '../../types/Option'

/** The values with the default of each option that is among them without a value */
export function withOptionDefaults(values: Record<string, unknown>, options: Option[]): Record<string, unknown> {
  const withDefaults = { ...values }
  for (const { name, defaultValue } of options) {
    if (defaultValue !== undefined && Object.hasOwn(values, name)) {
      withDefaults[name] ??= defaultValue
    }
  }
  return withDefaults
}
