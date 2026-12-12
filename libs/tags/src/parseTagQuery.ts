import type { TagQuery } from './types/TagQuery'

/**
 * A query written as words, as on a command line, where nothing has to be quoted: each word an argument, a tag's name
 * or `!name`, and words joined by `+` the `or` of them. `ts !test lib source+config` is
 * `['ts', '!test', 'lib', or('source', 'config')]`. A name that is not among `names` (when given) is a problem, and
 * selects nothing; an empty word is left out with one.
 *
 * @param names - The names of the tags that may be named. Default: any name.
 */
export function parseTagQuery(
  words: readonly string[],
  names?: readonly string[]
): { query: TagQuery[]; problems: string[] } {
  const problems: string[] = []
  const argOf = (word: string): TagQuery | undefined => {
    const name = word.startsWith('!') ? word.slice(1) : word
    if (!name) {
      problems.push(`${JSON.stringify(word)} names no tag, and is left out.`)
      return undefined
    }
    if (names && !names.includes(name)) {
      problems.push(`${name} is no tag, so it selects nothing.`)
    }
    return word
  }
  const query = words.flatMap((word): TagQuery[] => {
    const parts = word
      .split('+')
      .map(argOf)
      .filter((part) => {
        return part !== undefined
      })
    if (word.includes('+')) {
      return parts.length ? [{ or: parts }] : []
    }
    return parts
  })
  return { query, problems }
}
