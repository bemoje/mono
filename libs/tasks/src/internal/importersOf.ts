import type { ImportGraph } from '../files/ImportGraph'

/** The graph turned around: for each file, the files that import it directly. */
export default function importersOf(graph: ImportGraph): (file: string) => readonly string[] {
  const importers = new Map<string, string[]>()
  for (const [file, imports] of graph) {
    for (const imported of imports) {
      importers.set(imported, [...(importers.get(imported) ?? []), file])
    }
  }
  return (file) => importers.get(file) ?? []
}
