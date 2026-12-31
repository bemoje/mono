import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from '../SearchOptions'
import type { TypedOption } from './splitAtOptions'
import { isNegated } from './splitAtOptions'
import { splitAtOptions } from './splitAtOptions'
import { splitValues } from './splitAtOptions'

// The option that a word typed after no other is a value of
const PATH_TERMS = 'filepath' satisfies keyof SearchOptions

type OptionValue = string[] | string | boolean | undefined

// A list is added to what the option of the name has
type NamedValue = [name: string, value: OptionValue]

/**
 * Reads what is typed in the prompt of a search as its options. A word is an option only when it is one whole,
 * as ` -t `, or one with its value, as `--text=name`: `-tname` is a glob of the path. The words after an option that takes values are its values, up to the next
 * option; the word after one that takes a single value (`-c`) is that value, and without one it has its implicit
 * value. Any other word is a glob of `--filepath`. So `src index.ts -t someMethod` is `-f src index.ts -t someMethod`.
 * Each list of words is read on its own, so no value reaches into the next, and what a later one says wins.
 */
export function parseSearchInput(options: readonly Option[], ...wordLists: (readonly string[])[]): SearchOptions {
  const values: Record<string, OptionValue> = {}
  const typed = wordLists.flatMap((words) => {
    return splitAtOptions(options, words)
  })
  for (const [name, value] of typed.flatMap(readTyped)) {
    values[name] = Array.isArray(value) ? [...listOf(values[name]), ...value] : value
  }
  // The cast holds: the names are those of the options the type is made of
  return values as SearchOptions
}

function readTyped(typed: TypedOption): NamedValue[] {
  const { option } = typed
  const { values, others } = splitValues(typed)
  const globs = termsOf(PATH_TERMS, others)
  if (!option) {
    return globs
  }
  if (option.type === 'boolean') {
    return [[option.name, !isNegated(typed)], ...globs]
  }
  if (option.variadic) {
    return termsOf(option.name, values)
  }
  return [[option.name, values[0] ?? option.implicitValue], ...globs]
}

function termsOf(name: string, terms: string[]): NamedValue[] {
  return terms.length ? [[name, terms]] : []
}

function listOf(value: OptionValue): string[] {
  return Array.isArray(value) ? value : []
}
