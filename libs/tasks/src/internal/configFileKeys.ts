import type { FileHashes } from '../types/FileHashes'
import type { ImportGraph } from '../types/ImportGraph'
import closureFingerprints from './closureFingerprints'

/**
 * What is compared of each config file of a task: its hash, or, when the import graph has it, the fingerprint of its
 * closure (the file and every file it imports, directly or through others, each with its hash), so that a change in a
 * file that a config of code imports counts as a change of the config. A file without a hash is left out.
 *
 * @param hashOf - The hash of a file, undefined when it is not there: of the config files and of what they import.
 */
export default function configFileKeys(
  configFiles: readonly string[],
  hashOf: (file: string) => string | undefined,
  graph: ImportGraph | undefined
): FileHashes {
  const inGraph = configFiles.filter((file) => {
    return graph?.has(file) && hashOf(file) !== undefined
  })
  const fingerprints = graph ? closureFingerprints(inGraph, hashOf, graph) : {}
  return Object.fromEntries(
    configFiles.flatMap((file) => {
      const key = Object.hasOwn(fingerprints, file) ? fingerprints[file] : hashOf(file)
      return key === undefined ? [] : [[file, key] as const]
    })
  )
}
