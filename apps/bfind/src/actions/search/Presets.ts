import type { Option } from '@bemoje/cli/Option'
import { splitPositionals } from './prompt/splitAtOptions'
import { splitWords } from '../../util/splitWords'

/**
 * What a preset is typed with before its name, on the command line and in the prompt (`+docs`): in the prompt, a word
 * without an option is a glob of the path.
 */
export const PRESET_MARK = '+'

/** The words typed: the presets (`+docs`), and the others. */
export type TypedPresets = { presets: string[]; others: string[] }

/**
 * The presets of the config, by name: options of `bfind files` with their values, as they are typed in the prompt
 * (`-f docs -e md`), which are typed before what is given, as `--last` types what was searched last. A preset is typed
 * as its name after `PRESET_MARK`: `+docs`.
 */
export class Presets {
  private readonly textByName: Readonly<Record<string, string>>
  /** the options that a preset may have: those that the prompt reads */
  private readonly options: Option[]

  constructor(textByName: Readonly<Record<string, string>>, options: Option[]) {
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

  /** Throws for the first preset with a word that is no option it can have nor the value of one. */
  assertValid(): void {
    for (const [name, text] of Object.entries(this.textByName)) {
      const [stray] = splitPositionals(this.options, splitWords(text)).positionals
      if (stray !== undefined) {
        throw new Error(`The preset ${name} has ${stray}, which is no option of a search nor the value of one.`)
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

  /** The name of the preset that a word types (`+docs`), if it types one. */
  private nameOf(word: string): string | undefined {
    const name = word.slice(PRESET_MARK.length)
    return word.startsWith(PRESET_MARK) && Object.hasOwn(this.textByName, name) ? name : undefined
  }

  /** What is wrong with a word, given on the command line, that types no preset. */
  private unknownProblem(word: string): string {
    const typedNames = this.typedNames()
    const presets = typedNames.length
      ? `the presets are ${typedNames.join(', ')}`
      : 'the config has none (presets)'
    return `${word} is no preset: ${presets}. A glob of the path is given by -f.`
  }
}
