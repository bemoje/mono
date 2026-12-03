/** Union of all option usage pattern types */
export type OptionUsage<Long extends string> =
  // boolean flag
  | `-${string}, --${Long}`
  // required string option
  | `-${string}, --${Long} <${string}>`
  // optional string option
  | `-${string}, --${Long} [${string}]`
  // required variadic option
  | `-${string}, --${Long} <${string}...>`
  // optional variadic option
  | `-${string}, --${Long} [${string}...]`
