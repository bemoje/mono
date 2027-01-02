/**
 * The name and the aliases of a subcommand as it is added: by its name alone, or after its aliases, each before a `|`.
 * `'s | search'` is `'search'` with the alias `'s'`.
 */
export function parseSubcommandSpec(spec: string): { name: string; aliases: string[] } {
  const names = spec.split('|').map((part) => {
    return part.trim()
  })
  // there is one: a split string has a part
  const name = names.pop()!
  if (!name || names.includes('')) {
    throw new Error(
      `A subcommand is added by its name, or by its aliases and its name: 's | search'. Got "${spec}".`
    )
  }
  return { name, aliases: names }
}
