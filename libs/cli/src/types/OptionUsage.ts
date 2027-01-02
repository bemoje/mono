/**
 * How an option is declared: `-v, --verbose`, `-o, --output <path>`. The short flag may be left out.
 *
 * - `--verbose` is a flag, which takes no value.
 * - `--output <path>` has to be typed, and `--output [path]` may be left out. Both need their value when they are
 *   typed.
 * - `--ext <names...>` has to be typed with one value or more. `--ext [names...]` may be left out, and takes any
 *   number.
 *
 * With an implicit value, `--output` can also be typed alone. With `required: false`, an option with `<...>` may be
 * left out too.
 */
export type OptionUsage<Long extends string> =
  | `${OptionShortFlag}--${Long}`
  | `${OptionShortFlag}--${Long} <${string}>`
  | `${OptionShortFlag}--${Long} [${string}]`
  | `${OptionShortFlag}--${Long} <${string}...>`
  | `${OptionShortFlag}--${Long} [${string}...]`

type OptionShortFlag = '' | `-${string}, `
