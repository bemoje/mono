import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from './SearchOptions'

/**
 * Reads what is typed in the prompt of `bfind search` as its options. A word is an option only when it is one whole,
 * as ` -f `: `-fname` is a search term. The words after an option that takes values are its values, up to the next
 * option; any other word is a term of `--path`. So `src index.ts -f someMethod` is `-p src index.ts -f someMethod`.
 */
export function parseSearchInput(options: Option[], words: string[]): SearchOptions {
  const opts: Record<string, unknown> = {}
  let list = 'path'
  for (const word of words) {
    const option = options.find((o) => {
      return (
        word === `--${o.long}` || word === `-${o.short}` || (o.type === 'boolean' && word === `--no-${o.long}`)
      )
    })
    if (!option) {
      ;((opts[list] ??= []) as string[]).push(word)
    } else if (option.type === 'boolean') {
      opts[option.name] = !word.startsWith('--no-')
      list = 'path'
    } else {
      list = option.name
    }
  }
  return opts as SearchOptions
}
