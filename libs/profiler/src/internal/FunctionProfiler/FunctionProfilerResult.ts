/** What a function profiler measured: the calls, and the times in microseconds. */
export type FunctionProfilerResult = {
  /**
   * Number of method calls
   */
  calls: number

  /**
   * Total execution time in microseconds
   */
  totalTimeUs?: number

  /**
   * Total execution time in microseconds
   */
  avgTimeUs?: number

  /**
   * Fastest execution time in microseconds
   */
  minTimeUs?: number

  /**
   * Slowest execution time in microseconds
   */
  maxTimeUs?: number
}
