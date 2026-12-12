import type { ImportGraph } from '../types/ImportGraph'
import diskCaseOf from './diskCaseOf'

/**
 * An import graph in the form the lib keeps paths in: each file from the root (absolute when outside it), with forward
 * slashes, in the case it has on disk. A graph given in another form (backslashes, absolute paths, another case) is so
 * followed instead of being silently of no use. Two keys of one file are merged.
 */
export default function normalizeImportGraph(graph: ImportGraph, root: string): ImportGraph {
  const diskCase = diskCaseOf(root)
  const keyOf = (file: string) => {
    return diskCase(file.replaceAll('\\', '/'))
  }
  const normalized = new Map<string, string[]>()
  for (const [file, imports] of graph) {
    const key = keyOf(file)
    normalized.set(key, [...new Set([...(normalized.get(key) ?? []), ...imports.map(keyOf)])])
  }
  return normalized
}
