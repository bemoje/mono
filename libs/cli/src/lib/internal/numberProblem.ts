import type { Option } from '../../types/Option'

/** What is wrong with a word of a number option: nothing when it says a finite number */
export function numberProblem({ flags }: Option, word: string): string | undefined {
  const isNumber = word.trim() !== '' && Number.isFinite(Number(word))
  return isNumber ? undefined : `Invalid option value ${flags}: Got \`${word}\`. Expected a number.`
}
