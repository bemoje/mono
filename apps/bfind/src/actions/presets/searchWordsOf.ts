import type { Option } from '@bemoje/cli/Option'

// What is left of a word, and whether the word after it goes with it
type Read = { words: string[]; takesNext: boolean }

/**
 * The words of a command line that are of the search: without every option of `options` that is none of
 * `searchOptions`, which is about the run (`--debug`, `--save-preset`), and without its value, however it is typed,
 * also among short flags given together. The others stay as they are typed.
 */
export function searchWordsOf(
  argv: readonly string[],
  options: readonly Option[],
  searchOptions: readonly Option[]
): string[] {
  const isOfRun = (option: Option) => {
    return !searchOptions.includes(option)
  }
  const words: string[] = []
  let isRunValue = false
  for (const word of argv) {
    if (isRunValue) {
      isRunValue = false
      continue
    }
    const read = word.startsWith('--') ? readLong(word, options, isOfRun) : readShorts(word, options, isOfRun)
    words.push(...read.words)
    isRunValue = read.takesNext
  }
  return words
}

// `--name`, `--name=value` or `--no-name`
function readLong(word: string, options: readonly Option[], isOfRun: (option: Option) => boolean): Read {
  const [flag] = word.split('=')
  const option = options.find(({ long, name }) => {
    return [long, name, `no-${long}`, `no-${name}`].includes(flag.slice(2))
  })
  return option && isOfRun(option)
    ? { words: [], takesNext: option.type === 'string' && flag === word }
    : { words: [word], takesNext: false }
}

// A short flag, or flags given together: what follows one that takes a value is
// its value. A word that is no option has none of them
function readShorts(word: string, options: readonly Option[], isOfRun: (option: Option) => boolean): Read {
  if (!word.startsWith('-') || word === '-') {
    return { words: [word], takesNext: false }
  }
  let kept = ''
  for (let at = 1; at < word.length; at++) {
    const option = options.find(({ short }) => {
      return short === word[at]
    })
    const isDropped = !!option && isOfRun(option)
    if (option?.type === 'string') {
      kept += isDropped ? '' : word.slice(at)
      return { words: kept ? [`-${kept}`] : [], takesNext: isDropped && at === word.length - 1 }
    }
    kept += isDropped ? '' : word[at]
  }
  return { words: kept ? [`-${kept}`] : [], takesNext: false }
}
