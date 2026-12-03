/**
 * The files of the repo that each file imports directly, by path from the root with forward slashes. A file that is
 * not a key imports nothing. It may have cycles. The lib does not make it: a run is given it.
 */
export type ImportGraph = ReadonlyMap<string, readonly string[]>
