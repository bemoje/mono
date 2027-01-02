/**
 * Gets the name and the aliases out of what a subcommand is added by: `'s | search'` gives the name `'search'` and the
 * alias `'s'`. Each alias stands before the name, followed by a `|`.
 *
 * @throws When the name or an alias is empty.
 */
export function parseSubcommandSpec(spec: string): { name: string; aliases: string[] } {
  const names = spec.split('|').map((part) => {
    return part.trim()
  })
  // a text that is split has at least one part
  const name = names.pop()!
  if (!name || names.includes('')) {
    throw new Error(
      `A subcommand is added by its name, or by its aliases and its name: 's | search'. Got "${spec}".`
    )
  }
  return { name, aliases: names }
}
