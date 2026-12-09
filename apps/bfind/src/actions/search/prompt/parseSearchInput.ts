import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from '../SearchOptions'
import { isOptionWord } from '../../../util/isOptionWord'

/**
 * Reads what is typed in the prompt of `bfind search` as its options. A word is an option only when it is one whole,
 * as ` -f `: `-fname` is a search term. The words after an option that takes values are its values, up to the next
 * option; the word after one that takes a single value (`-c`) is that value, and without one it has its implicit
 * value. Any other word is a term of `--path`. So `src index.ts -f someMethod` is `-p src index.ts -f someMethod`.
 */
export function parseSearchInput(options: Option[], words: string[]): SearchOptions {
  const opts: Record<string, unknown> = {}
  let list = 'path'
  // The option that the next word is the value of
  let valueOf: Option | undefined
  for (const word of words) {
    const option = options.find((o) => {
      return isOptionWord(word, o) || (o.type === 'boolean' && word === `--no-${o.long}`)
    })
    if (!option) {
      if (valueOf) {
        opts[valueOf.name] = word
      } else {
        ;((opts[list] ??= []) as string[]).push(word)
      }
    } else if (option.type === 'boolean') {
      opts[option.name] = !word.startsWith('--no-')
      list = 'path'
    } else if (option.variadic) {
      list = option.name
    } else {
      opts[option.name] = option.implicitValue
      list = 'path'
    }
    valueOf = option && option.type === 'string' && !option.variadic ? option : undefined
  }
  return opts as SearchOptions
}
