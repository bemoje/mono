import type { Option } from '../../types/Option'

// no exponent, other base, plus sign, bare point or whitespace
const PLAIN_DECIMAL = /^-?\d+(\.\d+)?$/

/** What is wrong with a word of a number option: nothing when it is a plain decimal, as `-3` and `0.5` are */
export function numberProblem({ flags }: Option, word: string): string | undefined {
  // enough digits are no finite number
  const isNumber = PLAIN_DECIMAL.test(word) && Number.isFinite(Number(word))
  return isNumber ? undefined : `Invalid option value ${flags}: Got \`${word}\`. Expected a number.`
}
