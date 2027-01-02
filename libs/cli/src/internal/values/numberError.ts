// an exponent, another base, a plus sign, a bare point and a space are not
// allowed
const PLAIN_DECIMAL = /^-?\d+(\.\d+)?$/

/** Says why a text is no number, or gives undefined when it is a plain decimal number, such as `-3` or `0.5`. */
export function numberError(text: string): string | undefined {
  // a number with very many digits would become infinite
  const isNumber = PLAIN_DECIMAL.test(text) && Number.isFinite(Number(text))
  return isNumber ? undefined : `Got \`${text}\`. Expected a number.`
}
