import type { Choice } from 'prompts'
import type { ChoiceMeta } from './types/ChoiceMeta'
import type { FsChoiceMeta } from './types/FsChoiceMeta'
import type { PromptObject } from 'prompts'

/**
 * Initialize choices for a prompt by attaching meta data to each choice object, once: a choice keeps the title it was
 * first given (`origTitle`) through the titles that a prompt colors, also when the prompt is run again.
 *
 * @param obj - The prompt object.
 * @param choices - The choices to initialize.
 */
export function initChoices<T extends ChoiceMeta | FsChoiceMeta>(obj: PromptObject, choices: Choice[]) {
  choices.forEach((choice, index) => {
    if (!Object.hasOwn(choice, 'meta')) {
      const isDir = choice.description?.startsWith('[]') ?? false
      Object.defineProperty(choice, 'meta', {
        value: { index, words: choice.title.split(' '), origTitle: choice.title, ...(isDir ? { isDir } : {}) },
        enumerable: false,
        configurable: true,
        writable: true,
      })
    }
  })
  return (choices as T[]).map((choice) => {
    choice.title = choice.meta.origTitle
    return choice
  })
}
