import type { ImportGraph } from '../types/ImportGraph'
import { createHash } from 'node:crypto'
import reachable from './reachable'

/**
 * For each input file, the fingerprint of its closure: the file and every file it reaches through the graph, each with
 * its hash (`-` for one that is not there), in a stable order. It changes when any of them changes, comes, goes or is no
 * longer reached.
 *
 * @param hashOf - The hash of a file, undefined when it is not there.
 */
export default function closureFingerprints(
  inputs: readonly string[],
  hashOf: (file: string) => string | undefined,
  graph: ImportGraph
): Record<string, string> {
  return Object.fromEntries(
    inputs.map((input) => {
      const fingerprint = createHash('sha256')
      for (const file of [
        ...reachable([input], (one) => {
          return graph.get(one) ?? []
        }),
      ].sort()) {
        fingerprint.update(`${file}\0${hashOf(file) ?? '-'}\n`)
      }
      return [input, fingerprint.digest('hex')]
    })
  )
}
