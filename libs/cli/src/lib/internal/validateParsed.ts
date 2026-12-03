import type { Argument } from '../../types/Argument'
import type { Option } from '../../types/Option'
import { entriesOf } from '@bemoje/object/entriesOf'

/**
 * Validate parsed arguments and option values, returning errors or undefined. `rawNames` gives the flag as it was
 * written (`-z`) for an option name parseArgs found, and an option named in `invalid` already has an error.
 */
export function validateParsed(
  args: unknown[],
  optionValues: Record<string, unknown>,
  argDefs: Argument[],
  optionDefs: Option[],
  rawNames: Record<string, string> = {},
  invalid: Set<string> = new Set()
): string[] | undefined {
  return argDefs
    .map((def, index) => {
      const value = args[index]
      if (def.required && (def.variadic ? Array.isArray(value) && value.length === 0 : value === undefined)) {
        return `Missing argument [${index}] ${def.usage}`
      }
      if (def.choices && value !== undefined && ![value].flat().every((v) => def.choices!.includes(v as string))) {
        return `Invalid argument [${index}] ${def.usage}: Got \`${value}\`. Accepted values: [${def.choices
          .map((c) => `\`${c}\``)
          .join(',')}]`
      }
    })
    .concat(
      entriesOf(optionValues).map(([key, value]) => {
        const def = optionDefs.find((o) => o.name === key)!
        if (!def) {
          return `Unknown option ${rawNames[key] ?? `--${key}`}`
        }
        if (
          def.choices &&
          value !== undefined &&
          !((def.variadic ? value : [value]) as string[]).every((v) => def.choices!.includes(v))
        ) {
          return `Invalid option value ${def.flags}: Got \`${value}\`. Accepted values: [${def.choices
            .map((c) => `\`${c}\``)
            .join(',')}]`
        }
      })
    )
    .concat(
      optionDefs.map((def) => {
        const value = optionValues[def.name]
        if (
          def.required &&
          !invalid.has(def.name) &&
          (value === undefined || (Array.isArray(value) && !value.length))
        ) {
          return `Missing option ${def.flags}`
        }
      })
    )
    .filter((s) => s !== undefined)
    .reduce((acc, curr) => (acc ?? []).concat(curr), undefined as string[] | undefined)
}
