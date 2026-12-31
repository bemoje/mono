import { JSON_BACKSLASH_HINT } from '../../constants'
import type { Option } from '@bemoje/cli/Option'
import type { SearchOptions } from './SearchOptions'
import { parseSearchInput } from './prompt/parseSearchInput'
import { positionalsOf } from './prompt/splitAtOptions'
import { readOptionWord } from './prompt/splitAtOptions'
import { splitWords } from '../../util/splitWords'
import { toError } from '@bemoje/fn/toError'

/**
 * What a preset is typed with before its name, on the command line and in the prompt (`+docs`): in the prompt, a word
 * without an option is a glob of the path.
 */
export const PRESET_MARK = '+'

// What a preset may still have of an option that there is no longer, and why it
// is to be removed
const RELATIVE_IS_DEFAULT = 'paths are relative to the current working directory, which is searched, by default.'
const REMOVED_WORDS = new Map([
  ['-R', RELATIVE_IS_DEFAULT],
  ['--relative', RELATIVE_IS_DEFAULT],
  ['--no-relative', '-A shows full paths, and -c searches another directory.'],
])

// Written as an option, alone or with a value: -x, --long, --long=value
const OPTION_LIKE = /^(?:-[a-z]|--[a-z][\w-]*)(?:=.*)?$/i

// JSON makes one of a backslash that is written once: \b, \n
const CONTROL_CHARACTER = /\p{Cc}/u

/** The words typed: the presets (`+docs`), and the others. */
export type TypedPresets = { presets: string[]; others: string[] }

/**
 * The presets of the config, by name: options of a search with their values, as they are typed in the prompt
 * (`-f docs -e md`), which are typed before what is given, as `--last` types what was searched last. A preset is typed
 * as its name after a plus sign: `+docs`. The default preset has no name: every search starts from it.
 */
export class Presets {
  private readonly textByName: Readonly<Record<string, string>>
  // Those that the prompt reads: a preset may have no other
  private readonly options: Option[]
  private readonly defaultText: string

  constructor(textByName: Readonly<Record<string, string>>, options: Option[], defaultText = '') {
    this.textByName = textByName
    this.options = options
    this.defaultText = defaultText
  }

  /** The presets, as they are typed: `+docs`. */
  typedNames(): string[] {
    return Object.keys(this.textByName).map((name) => {
      return `${PRESET_MARK}${name}`
    })
  }

  /**
   * The words of the presets typed (`+docs`), in their order. Throws for a word that is no preset typed, and for a
   * preset that cannot be read.
   */
  wordsOf(typed: readonly string[]): string[] {
    return typed.flatMap((word) => {
      const name = this.nameOf(word)
      if (name === undefined) {
        throw new Error(this.unknownProblem(word))
      }
      return this.checkedWords(`The preset ${name}`, this.textByName[name])
    })
  }

  /**
   * The options that the words say, those of the presets typed in them (`+docs`) among them. A preset is read before
   * the other words, wherever it is typed: what is typed wins over what it says.
   */
  optionsOf(words: readonly string[]): SearchOptions {
    return parseSearchInput(this.options, ...this.wordListsOf(words))
  }

  /**
   * The options of a search for the words: those they say, after those of the default preset, which every search
   * loads first, so that what is typed wins over it.
   */
  searchOptionsOf(words: readonly string[]): SearchOptions {
    return parseSearchInput(this.options, splitWords(this.defaultText), ...this.wordListsOf(words))
  }

  /**
   * Throws for the first preset that cannot be read, the default one first: one with a control character, with a quote
   * that nothing closes, or with a word that is no option it can have nor the value of one.
   */
  assertValid(): void {
    this.checkedWords('The defaultPreset', this.defaultText)
    for (const [name, line] of Object.entries(this.textByName)) {
      this.checkedWords(`The preset ${name}`, line)
    }
  }

  /** The presets typed in the prompt (`+docs`), and the other words: one that types no preset, as `+types`, is a glob. */
  splitTyped(words: readonly string[]): TypedPresets {
    const typed: TypedPresets = { presets: [], others: [] }
    for (const word of words) {
      const side = this.nameOf(word) === undefined ? typed.others : typed.presets
      side.push(word)
    }
    return typed
  }

  // Those of the presets typed, then the others
  private wordListsOf(words: readonly string[]): string[][] {
    const typed = this.splitTyped(words)
    return [this.wordsOf(typed.presets), typed.others]
  }

  // The words of the line of a preset, which the message calls `preset`. Throws
  // for one that is no option of a search nor the value of one
  private checkedWords(preset: string, line: string): string[] {
    const words = wordsOfLine(preset, line)
    const [stray] = this.strayWords(words)
    if (stray !== undefined) {
      throw new Error(
        `${preset} has ${stray}, which is no option of a search nor the value of one.${hintFor(stray)}`
      )
    }
    return words
  }

  // First those written as an option that there is none of, which would else be
  // taken for a value of the option before them
  private strayWords(words: string[]): string[] {
    const unknownOptions = words.filter((word) => {
      return OPTION_LIKE.test(word) && !readOptionWord(this.options, word)
    })
    return [...unknownOptions, ...positionalsOf(this.options, words)]
  }

  // The preset that a word such as +docs types, if it types one
  private nameOf(word: string): string | undefined {
    const name = word.slice(PRESET_MARK.length)
    return word.startsWith(PRESET_MARK) && Object.hasOwn(this.textByName, name) ? name : undefined
  }

  // What is wrong with a word of the command line that types no preset
  private unknownProblem(word: string): string {
    const typedNames = this.typedNames()
    const presets = typedNames.length
      ? `the presets are ${typedNames.join(', ')}`
      : 'the config has none (presets)'
    return `${word} is no preset: ${presets}. A glob of the path is given by -f.`
  }
}

function wordsOfLine(preset: string, line: string): string[] {
  const control = CONTROL_CHARACTER.exec(line)?.[0]
  if (control) {
    throw new Error(
      `${preset} cannot be read: it has the control character ${JSON.stringify(control)}.\n${JSON_BACKSLASH_HINT}`
    )
  }
  try {
    return splitWords(line)
  } catch (error) {
    throw new Error(`${preset} cannot be read: ${toError(error).message}`, { cause: error })
  }
}

// What to do about a word of a preset that is no option of a search
function hintFor(stray: string): string {
  const removed = REMOVED_WORDS.get(stray)
  if (removed) {
    return ` Remove it (bfind config edit): ${removed}`
  }
  return stray.startsWith('-') ? ' A value that starts with a dash is written as in --text=-x.' : ''
}
