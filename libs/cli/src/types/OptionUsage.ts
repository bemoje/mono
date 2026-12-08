/** Union of all option usage pattern types. The short flag may be left out: `--long` */
export type OptionUsage<Long extends string> =
  // boolean flag
  | `${OptionShortFlag}--${Long}`
  // required string option
  | `${OptionShortFlag}--${Long} <${string}>`
  // optional string option
  | `${OptionShortFlag}--${Long} [${string}]`
  // required variadic option
  | `${OptionShortFlag}--${Long} <${string}...>`
  // optional variadic option
  | `${OptionShortFlag}--${Long} [${string}...]`

/** what comes before the long name of an option: its short flag, or nothing */
type OptionShortFlag = '' | `-${string}, `
