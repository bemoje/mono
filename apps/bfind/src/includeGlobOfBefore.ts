import { cutAtBars } from './util/cutAtBars'

// This matches a group of alternatives, such as `(a|b)`, without a group inside
// it. A group with a character before it, such as `@(a|b)`, does not match
const GROUP_OF_ALTERNATIVES = /(?<![!@+*?[])\(((?:\[[|()]\]|[^()])*\|(?:\[[|()]\]|[^()])*)\)/g

/**
 * Rewrites a root directory from an earlier version as an include that names the same directories. In that version, a
 * `|` and the parentheses around it were characters of the path, so they are escaped here.
 */
export function includeGlobOfBefore(rootdir: string): string {
  const withoutGroups = rootdir.replaceAll(GROUP_OF_ALTERNATIVES, (_group, text: string) => {
    return `[(]${text.replaceAll(/(?<!\[)\|/g, '[|]')}[)]`
  })
  return cutAtBars(withoutGroups).join('[|]')
}
