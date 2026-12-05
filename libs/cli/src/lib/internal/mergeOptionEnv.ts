import type { Option } from '../../types/Option'

/**
 * Give each option that was not named in argv the value of its environment variable (`env`), when that is set: it
 * wins over the default value of the option, and loses to argv. A boolean option is true for `true`, `t`, `yes`, `y`
 * and `1` in any case, and false for anything else. A variadic option gets the parts between commas, trimmed, without
 * the empty ones.
 */
export function mergeOptionEnv(values: Record<string, unknown>, options: Option[], given: Set<string>): void {
  for (const option of options) {
    const raw = option.env === undefined ? undefined : process.env[option.env]
    if (raw === undefined || given.has(option.name)) {
      continue
    }
    values[option.name] =
      option.type === 'boolean'
        ? /^(t(rue)?|y(es)?|1)$/i.test(raw)
        : option.variadic
          ? raw
              .split(',')
              .map((part) => part.trim())
              .filter(Boolean)
          : raw
  }
}
