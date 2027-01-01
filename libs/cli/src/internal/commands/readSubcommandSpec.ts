/**
 * The name and the aliases of a subcommand as it is added: by its name alone, or after its aliases, each before a `|`.
 * `'s | search'` is `'search'` with the alias `'s'`.
 */
export function readSubcommandSpec(spec: string): { name: string; aliases: string[] } {
  const words = spec.split('|').map((word) => {
    return word.trim()
  })
  // there is one: a split string has a part
  const name = words.pop()!
  if (!name || words.includes('')) {
    throw new Error(
      `A subcommand is added by its name, or by its aliases and its name: 's | search'. Got "${spec}".`
    )
  }
  return { name, aliases: words }
}
