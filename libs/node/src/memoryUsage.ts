import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import { round } from '@bemoje/number/round'

/**
 * Returns the memory usage of the Node.js process with values converted from bytes to megabytes and rounded to the specified precision.
 */
export function memoryUsage(
  /** The number of decimals that each value is rounded to. */
  precision: number = 2
): NodeJS.MemoryUsage {
  const mem = process.memoryUsage()
  return {
    rss: round(bytesToMegabytes(mem.rss), precision),
    heapTotal: round(bytesToMegabytes(mem.heapTotal), precision),
    heapUsed: round(bytesToMegabytes(mem.heapUsed), precision),
    external: round(bytesToMegabytes(mem.external), precision),
    arrayBuffers: round(bytesToMegabytes(mem.arrayBuffers), precision),
  }
}
