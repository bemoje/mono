import type { Option } from '../../types/Option'

/**
 * The words with the long name of each option (kebab-case) written as its camelCased name, as `--out-dir` is
 * `--outDir`: up to the `--` that ends the options
 */
export function camelCaseOptionNames(argv: string[], options: Option[]): string[] {
  const end = argv.includes('--') ? argv.indexOf('--') : argv.length
  const renamed = options.filter((option) => {
    return option.long !== option.name
  })
  const camelCased = argv.slice(0, end).map((word) => {
    return renamed.reduce(withNameOf, word)
  })
  return [...camelCased, ...argv.slice(end)]
}

/** The word with the long name of the option, where it has it, written as the name of the option */
function withNameOf(word: string, { long, name }: Option): string {
  if (word === `--${long}` || word.startsWith(`--${long}=`)) {
    return `--${name}${word.slice(2 + long.length)}`
  }
  return word === `--no-${long}` ? `--no-${name}` : word
}
