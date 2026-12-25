/**
 * The tags of a generated part of a README, as comments: `<!-- NAME_START generated, overwritten -->` and
 * `<!-- NAME_END -->`.
 */
export function readmePartTags(name: string): [start: string, end: string] {
  return [`<!-- ${name}_START generated, overwritten -->`, `<!-- ${name}_END -->`]
}
