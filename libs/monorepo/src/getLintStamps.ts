import type { LintGraph } from './types/LintGraph'
import type { LintStamp } from './types/LintStamp'
import type { LintStamps } from './types/LintStamps'
import { hashOfFiles } from './hashOfFiles'
import upath from 'upath'

/**
 * The stamp of each file the linter lints: a hash of every file whose content can alter its lint result. Those are the
 * global files with what they import, the file with what it imports however deep (imports of types and the package.json
 * of each workspace on the way included), and the files of the same name, which `bemoje/unique-export-names` compares
 * it with. Where an import on the way is not known, every file of the repo.
 *
 * @param hashOf - The hash of the content of a file (`hashOfFile`).
 */
export function getLintStamps(graph: LintGraph, hashOf: (file: string) => string): LintStamps {
  const global = [...closureOf(graph.imports, graph.global)]
  const byName = Map.groupBy(graph.files, nameOf)
  const unknown = new Set(graph.unknown)
  const files = new Map(
    graph.files.map((file): [string, LintStamp] => {
      const imported = [...closureOf(graph.imports, [file])]
      const isKnown = ![...global, ...imported].some((dependency) => {
        return unknown.has(dependency)
      })
      const own = isKnown ? [...imported, ...(byName.get(nameOf(file)) ?? [])] : graph.repoFiles
      const dependencies = [...new Set([...global, ...own, file])].sort()
      return [file, { stamp: hashOfFiles(dependencies, hashOf), dependencies }]
    })
  )
  return { global: global.sort(), files }
}

/** The files, with what they import however deep. */
function closureOf(imports: LintGraph['imports'], files: readonly string[]): Set<string> {
  const seen = new Set(files)
  const stack = [...files]
  for (let file = stack.pop(); file !== undefined; file = stack.pop()) {
    for (const imported of imports[file] ?? []) {
      if (!seen.has(imported)) {
        seen.add(imported)
        stack.push(imported)
      }
    }
  }
  return seen
}

/** The name of a file as `bemoje/unique-export-names` reads it: its base name without the extension. */
function nameOf(file: string): string {
  return upath.basename(file, upath.extname(file))
}
