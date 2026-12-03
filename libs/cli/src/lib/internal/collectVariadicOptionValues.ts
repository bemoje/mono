import type { Option } from '../../types/Option'

/**
 * Collect the positional tokens that follow a variadic string option into its values, up to the next option or `--`.
 * An option given more than once gets the values of every time it was given, and each positional taken is removed from
 * the positionals at its own place, not at the first one of the same text.
 */
export function collectVariadicOptionValues(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parsed: { tokens: any[]; values: any; positionals: string[] },
  options: Option[]
): void {
  const taken = new Set<number>()
  const collected = new Map<string, string[]>()

  for (let i = 0; i < parsed.tokens.length; i++) {
    const token = parsed.tokens[i]
    if (token.kind !== 'option') {
      continue
    }

    const def = options.find((o) => o.name === token.name)
    if (!def?.variadic || def.type !== 'string') {
      continue
    }

    const values = collected.get(token.name) ?? []
    collected.set(token.name, values)
    if (token.value !== undefined) {
      values.push(token.value)
    }
    let j = i + 1
    while (j < parsed.tokens.length && parsed.tokens[j].kind === 'positional') {
      values.push(parsed.tokens[j].value)
      taken.add(j)
      j++
    }
  }

  if (taken.size) {
    parsed.positionals = parsed.tokens
      .filter((token, index) => token.kind === 'positional' && !taken.has(index))
      .map((token) => token.value as string)
  }

  for (const [name, values] of collected) {
    Reflect.set(parsed.values, name, values)
  }
}
