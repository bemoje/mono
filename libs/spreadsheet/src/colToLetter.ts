/**
 * Converts a column number to a column letter (e.g. 1 => 'A', 27 => 'AA').
 * @param zeroIndexed Whether `col` is counted from 0.
 * @throws If `col` is not an integer, or is below the first index.
 * @example ```ts
 * colToLetter(1)
 * //=> 'A'
 * colToLetter(27)
 * //=> 'AA'
 * colToLetter(1, true)
 * //=> 'B'
 * ```
 */
export function colToLetter(col: number, zeroIndexed = false): string {
  const firstIndex = zeroIndexed ? 0 : 1
  if (!Number.isInteger(col)) {
    throw new TypeError(`Expected col to be an integer. Got: ${col}`)
  }
  if (col < firstIndex) {
    throw new TypeError(`Expected col to be at least ${firstIndex}. Got: ${col}`)
  }
  let letter = ''
  let temp
  col += 1 - firstIndex
  while (col > 0) {
    temp = (col - 1) % 26
    letter = String.fromCharCode(temp + 65) + letter
    col = (col - temp - 1) / 26
  }
  return letter
}
