import { cutAtBars } from './util/cutAtBars'

// Parentheses with alternatives and no other parentheses in them, and not those
// of `@(...)` and the like
const GROUP_OF_ALTERNATIVES = /(?<![!@+*?[])\(((?:\[[|()]\]|[^()])*\|(?:\[[|()]\]|[^()])*)\)/g

/**
 * A root directory of before as an include, which names the same: a `|` and the parentheses around one were
 * characters of the path.
 */
export function includeGlobOfBefore(rootdir: string): string {
  const withoutGroups = rootdir.replaceAll(GROUP_OF_ALTERNATIVES, (_group, text: string) => {
    return `[(]${text.replaceAll(/(?<!\[)\|/g, '[|]')}[)]`
  })
  return cutAtBars(withoutGroups).join('[|]')
}
