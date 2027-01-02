import type { CamelCase } from './internal/options/CamelCase'
import type { OptionUsage } from './types/OptionUsage'

/**
 * Parses option flags string into its components. The long name is words of letters, digits and underscores, a letter
 * first, with one dash between two words.
 */
export function parseOptionFlags<Long extends string>(
  flags: OptionUsage<Long>
): { short: string | undefined; long: Long; name: CamelCase<Long>; argName: string | undefined } {
  const match = flags.match(/^(?:-(.+?), )?--([A-Za-z]\w*(?:-\w+)*)(?:\s*(<(.+?)>|\[(.+?)]))?$/)
  if (!match) {
    throw new Error(`Invalid option format: ${flags}`)
  }
  const [, short, long, , requiredValue, optionalValue] = match
  if (short !== undefined && short.length !== 1) {
    throw new Error(`Expected short name to be a single character. Got: -${short}`)
  }
  const argName = (requiredValue || optionalValue)?.replace(/\.{3}$/, '') || undefined
  const name = long.split('-').reduce((camelCased, word) => {
    return camelCased + word[0].toUpperCase() + word.slice(1)
  }) as CamelCase<Long>

  return { short, long: long as Long, name, argName }
}
