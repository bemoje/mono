import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/** Joins inputs into one, as if what each holds were typed after what the one before it holds. */
export function joinInputs(inputs: readonly ParsedInput[]): ParsedInput {
  return {
    options: inputs.flatMap(({ options }) => {
      return options
    }),
    args: inputs.flatMap(({ args }) => {
      return args
    }),
  }
}
