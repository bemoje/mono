/** The options of `mergeToolArgs`. */
export interface MergeToolArgsOptions {
  /** Other names of an option of the defaults, by the name the defaults use: `{ '-p': ['--project'] }`. */
  aliases?: Record<string, string[]>
  /** Options of the defaults that may be given more than once (`--import` of node): the words given never leave one out. */
  repeatable?: string[]
  /**
   * The words given are read for options only up to the first one that is not an option: what follows belongs to a
   * script that the tool runs (`node <options> script.ts <its arguments>`).
   */
  optionsEndAtPositional?: boolean
}

/**
 * The arguments to run a tool with: its default arguments, then the words given, as they are. A default option is left
 * out, with its value, when the words given name that option themselves: as `--cache-location x`,
 * `--cache-location=x`, `--no-cache` for `--cache`, or by another name of it (`aliases`). No word after `--` is read.
 *
 * @param defaults - The default arguments, as they are given to the tool. A word that does not start with `-` is the
 * value of the option before it: `['--cache', '--cache-location', '.cache/x', '-p', 'tsconfig.json']`.
 * @param words - What was given on the command line.
 */
export function mergeToolArgs(defaults: string[], words: string[], options: MergeToolArgsOptions = {}): string[] {
  const { aliases = {}, repeatable = [], optionsEndAtPositional = false } = options

  // The defaults, an option with its value each
  const groups: string[][] = []
  for (const word of defaults) {
    if (word.startsWith('-') || !groups.length) {
      groups.push([word])
    } else {
      groups.at(-1)!.push(word)
    }
  }

  // The options that the words given name
  const named = new Set<string>()
  for (const word of words) {
    if (word === '--' || (optionsEndAtPositional && !word.startsWith('-'))) {
      break
    }
    if (word.startsWith('-')) {
      const name = word.split('=')[0]
      named.add(name)
      if (name.startsWith('--no-')) {
        named.add(`--${name.slice(5)}`)
      }
    }
  }

  const isNamed = (option: string) =>
    !repeatable.includes(option) && [option, ...(aliases[option] ?? [])].some((name) => named.has(name))
  return [...groups.filter(([option]) => !isNamed(option.split('=')[0])).flat(), ...words]
}
