import { compareValues } from './compareValues'

const LEADING_ZEROS = /^0+(?=\d)/

/**
 * Compares two strings by their runs of digits and of what is no digit: by code unit, but a run of digits by its
 * value, so 'file2' is before 'file10'. Runs of the same value are compared as they are written: '01' is before
 * '1'.
 */
export function compareDigitRuns(runsOfA: readonly string[], runsOfB: readonly string[]): number {
  const shared = Math.min(runsOfA.length, runsOfB.length)
  for (let index = 0; index < shared; index++) {
    const order = compareRuns(runsOfA[index], runsOfB[index])
    if (order !== 0) {
      return order
    }
  }
  return runsOfA.length - runsOfB.length
}

function compareRuns(a: string, b: string): number {
  const areDigits = isDigit(a) && isDigit(b)
  return (areDigits ? compareDigits(a, b) : 0) || compareValues(a, b)
}

// Whether a run is one of digits: its first character says so
function isDigit(run: string): boolean {
  return run[0] >= '0' && run[0] <= '9'
}

// Without its leading zeros, the longer run of digits is the larger number
function compareDigits(a: string, b: string): number {
  const digitsOfA = a.replace(LEADING_ZEROS, '')
  const digitsOfB = b.replace(LEADING_ZEROS, '')
  return digitsOfA.length - digitsOfB.length || compareValues(digitsOfA, digitsOfB)
}
