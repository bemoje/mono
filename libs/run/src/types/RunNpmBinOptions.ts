import type { RunFileOptions } from './RunFileOptions'

/** The options of `runNpmBin`: those of `runFile`, and `of`, the package of the bin (by default the one named as it). */
export type RunNpmBinOptions = RunFileOptions & { of?: string }
