import type { Choice } from 'prompts'

export interface ISearchPromptMetaData {
  /** What was searched for: the input up to the stop sequence. */
  input: string
  /** What was typed after the stop sequence. */
  inputAfterStop: string
  /** Everything that was typed. */
  originalInput: string
  /** The keywords that were searched for. */
  keywords: string[]
  /** The choices that were listed. */
  result: Choice[]
}
