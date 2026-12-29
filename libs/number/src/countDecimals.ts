/** The number of decimals of the shortest text that gives the number: 1.5e-7 has 8. */
export function countDecimals(number: number): number {
  const [digits, exponent = '0'] = String(number).split('e')
  const written = digits.split('.')[1]?.length ?? 0
  return Math.max(0, written - Number(exponent))
}
