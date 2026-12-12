import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from '../SearchOptions'
import type { TypedOption } from './splitAtOptions'
import { isNegated } from './splitAtOptions'
import { splitAtOptions } from './splitAtOptions'
import { valuesOf } from './splitAtOptions'

/** The option that a word typed after no other is a value of. */
export const PATH_TERMS = 'filepath' satisfies keyof SearchOptions

type OptionValue = string[] | string | boolean | undefined

/** A value read for the option of the name. A list is added to what the option has. */
type NamedValue = [name: string, value: OptionValue]

/**
 * Reads what is typed in the prompt of `bfind files` as its options. A word is an option only when it is one whole,
 * as ` -t `: `-tname` is a glob of the path. The words after an option that takes values are its values, up to the next
 * option; the word after one that takes a single value (`-c`) is that value, and without one it has its implicit
 * value. Any other word is a glob of `--filepath`. So `src index.ts -t someMethod` is `-f src index.ts -t someMethod`.
 */
export function parseSearchInput(options: Option[], words: string[]): SearchOptions {
  const values: Record<string, OptionValue> = {}
  for (const [name, value] of splitAtOptions(options, words).flatMap(readTyped)) {
    values[name] = Array.isArray(value) ? [...listOf(values[name]), ...value] : value
  }
  // The names are those of the options of the command, which SearchOptions has the types of
  return values as SearchOptions
}

function readTyped(typed: TypedOption): NamedValue[] {
  const { option, following } = typed
  const values = valuesOf(typed)
  const globs = termsOf(PATH_TERMS, following.slice(values.length))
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

/** The terms as read for the option of the name, when there are any. */
function termsOf(name: string, terms: string[]): NamedValue[] {
  return terms.length ? [[name, terms]] : []
}

function listOf(value: OptionValue): string[] {
  return Array.isArray(value) ? value : []
}
