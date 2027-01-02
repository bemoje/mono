import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/** Joins what was typed on several command lines into one, in the same order. */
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
