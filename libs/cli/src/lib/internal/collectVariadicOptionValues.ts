import { NO_VALUES } from './NO_VALUES'
import type { Option } from '../../types/Option'

// a token of the parser of Node.js, as far as it is read here
type Token =
  | { kind: 'option'; name: string; value?: string }
  | { kind: 'positional'; value: string }
  | { kind: 'option-terminator' }

/**
 * Gives the positional tokens that follow a variadic string option to it as its values, up to the next option or
 * `--`: the values of each such option, of every time it was given, and the positionals that are left.
 */
export function collectVariadicOptionValues(
  tokens: readonly Token[],
  options: readonly Option[]
): { values: Record<string, string[]>; positionals: string[] } {
  const isVariadic = (name: string) => {
    const option = options.find((o) => {
      return o.name === name
    })
    return !!option?.variadic && option.type === 'string'
  }
  // without a prototype: an option may be named `'toString'`
  const values: Record<string, string[]> = Object.create(null)
  const positionals: string[] = []
  // The values of the variadic option that the positionals now go to
  let collecting: string[] | undefined

  for (const token of tokens) {
    if (token.kind === 'positional') {
      const target = collecting ?? positionals
      target.push(token.value)
    } else if (token.kind === 'option' && isVariadic(token.name)) {
      collecting = values[token.name] ??= []
      if (token.value !== undefined && token.value !== NO_VALUES) {
        collecting.push(token.value)
      }
    } else {
      collecting = undefined
    }
  }
  return { values, positionals }
}
