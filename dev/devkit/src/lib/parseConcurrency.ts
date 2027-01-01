/** The number of runs at a time that `--concurrency` asks for, which has to be a whole number from 1. */
export function parseConcurrency(concurrency: number): number {
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error(`--concurrency has to be a whole number from 1, not ${concurrency}`)
  }
  return concurrency
}
