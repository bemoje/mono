import type { CamelCase } from './internal/options/CamelCase'
import type { OptionUsage } from './types/OptionUsage'

/**
 * Split the declaration of an option, such as `-o, --out-dir <path>`, into its short flag, its long flag, its name in
 * camel case and the name of its value.
 *
 * The long flag starts with a letter. It has letters, digits and underscores, and single dashes between its words.
 *
 * @throws When `flags` does not have this form, or when the short flag is longer than one character.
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
