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

// The preset that every search starts from
const DEFAULT_PRESET = 'default'

// Written as an option, alone or with a value: -x, --long, --long=value
const OPTION_LIKE = /^(?:-[a-z]|--[a-z][\w-]*)(?:=.*)?$/i

// JSON makes one of a backslash that is written once: \b, \n
const CONTROL_CHARACTER = /\p{Cc}/u

/** The words typed: the presets (`+docs`), and the others. */
export type TypedPresets = { presets: string[]; others: string[] }

/**
 * The presets of the config, by name: options of a search with their values, as they are typed in the prompt
 * (`-f docs -e md`), which are typed before what is given, as `--last` types what was searched last. A preset is typed
 * as its name after a plus sign: `+docs`.
 */
export class Presets {
  private readonly textByName: Readonly<Record<string, string>>
  // Those that the prompt reads: a preset may have no other
  private readonly options: readonly Option[]

  constructor(textByName: Readonly<Record<string, string>>, options: readonly Option[]) {
    this.textByName = textByName
    this.options = options
  }

  /** The presets, as they are typed: `+docs`. */
  typedNames(): string[] {
    return Object.keys(this.textByName).map((name) => {
      return `${PRESET_MARK}${name}`
    })
  }

  /** The words of the presets typed (`+docs`), in their order. Throws for a word that is no preset typed. */
  wordsOf(typed: readonly string[]): string[] {
    return typed.flatMap((word) => {
      const name = this.nameOf(word)
      if (name === undefined) {
        throw new Error(this.unknownProblem(word))
      }
      return splitWords(this.textByName[name])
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
   * The options of a search for the words: those they say, after those of the preset `default`, which every search
   * loads first, so that what is typed wins over it.
   */
  searchOptionsOf(words: readonly string[]): SearchOptions {
    const byDefault = splitWords(this.textByName[DEFAULT_PRESET] ?? '')
    return parseSearchInput(this.options, byDefault, ...this.wordListsOf(this.withoutDefault(words)))
  }

  /** The words without `+default` where the config has that preset: a search loads it already. */
  withoutDefault(words: readonly string[]): string[] {
    return words.filter((word) => {
      return this.nameOf(word) !== DEFAULT_PRESET
    })
  }

  /**
   * Throws for the first preset that cannot be read: one with a control character, with a quote that nothing closes, or
   * with a word that is no option it can have nor the value of one.
   */
  assertValid(): void {
    for (const [name, line] of Object.entries(this.textByName)) {
      const [stray] = this.strayWords(this.readableWords(name, line))
      if (stray !== undefined) {
        const hint = stray.startsWith('-') ? ' A value that starts with a dash is written as in --text=-x.' : ''
        throw new Error(
          `The preset ${name} has ${stray}, which is no option of a search nor the value of one.${hint}`
        )
      }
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

  private readableWords(name: string, line: string): string[] {
    const control = CONTROL_CHARACTER.exec(line)?.[0]
    if (control) {
      throw new Error(
        `The preset ${name} cannot be read: it has the control character ${JSON.stringify(control)}.\n${JSON_BACKSLASH_HINT}`
      )
    }
    try {
      return splitWords(line)
    } catch (error) {
      throw new Error(`The preset ${name} cannot be read: ${toError(error).message}`, { cause: error })
    }
  }

  // First those written as an option that there is none of, which would else be
  // taken for a value of the option before them
  private strayWords(words: readonly string[]): string[] {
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
