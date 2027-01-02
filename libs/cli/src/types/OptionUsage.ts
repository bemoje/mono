/**
 * How an option is declared: `-v, --verbose`, `-o, --output <path>`. The short flag may be left out.
 *
 * - `--verbose` is a flag, which takes no value.
 * - `--output <path>` needs a value, and `--output [path]` takes one that may be left out.
 * - `--ext <names...>` needs one value or more, and `--ext [names...]` takes any number.
 */
export type OptionUsage<Long extends string> =
  | `${OptionShortFlag}--${Long}`
  | `${OptionShortFlag}--${Long} <${string}>`
  | `${OptionShortFlag}--${Long} [${string}]`
  | `${OptionShortFlag}--${Long} <${string}...>`
  | `${OptionShortFlag}--${Long} [${string}...]`

type OptionShortFlag = '' | `-${string}, `
