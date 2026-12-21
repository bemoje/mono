/** The number of runs at a time that `--concurrency` asks for: a whole number from 1, 10 when not given. */
export function parseConcurrency(value: string | undefined): number {
  const concurrency = Number(value ?? 10)
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error(`--concurrency has to be a whole number from 1, not "${value}"`)
  }
  return concurrency
}
