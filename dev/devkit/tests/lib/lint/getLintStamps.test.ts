import type { LintGraph } from '../../../src/lib/lint/LintGraph'
import { chooseFilesToLint } from '../../../src/lib/lint/chooseFilesToLint'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLintStamps } from '../../../src/lib/lint/getLintStamps'
import { it } from 'vitest'

// app.ts imports util.ts, which imports types.ts by `import type`; leaf.ts imports nothing; eslint.config.ts imports
// rules.ts.
const GRAPH: Readonly<LintGraph> = {
  files: ['app.ts', 'util.ts', 'types.ts', 'leaf.ts', 'eslint.config.ts'],
  imports: {
    'app.ts': ['util.ts', 'package.json'],
    'util.ts': ['types.ts', 'package.json'],
    'types.ts': ['package.json'],
    'leaf.ts': ['package.json'],
    'eslint.config.ts': ['rules.ts'],
  },
  unknown: [],
  hashes: {},
  global: ['eslint.config.ts', 'tsconfig.json'],
  repoFiles: [
    'app.ts',
    'util.ts',
    'types.ts',
    'leaf.ts',
    'eslint.config.ts',
    'rules.ts',
    'tsconfig.json',
    'README.md',
  ],
}

/** The files chosen after the files given changed, with the stamps of GRAPH stored. */
function chosenAfterChangeOf(graph: LintGraph, ...changed: string[]): string[] {
  const hashOf = (file: string) => {
    return `${file}@1`
  }
  const stored = Object.fromEntries(
    [...getLintStamps(graph, hashOf).files].map(([file, { stamp }]) => {
      return [file, stamp]
    })
  )
  const stamps = getLintStamps(graph, (file) => {
    return changed.includes(file) ? `${file}@2` : hashOf(file)
  })
  return chooseFilesToLint(stamps, stored)
}

/** The files chosen with the graph as it is after files were removed, with the stamps of GRAPH stored. */
function chosenAfterRemovalOf(after: LintGraph): string[] {
  const stampsOf = (graph: LintGraph) => {
    return getLintStamps(graph, String)
  }
  const stored = Object.fromEntries(
    [...stampsOf(GRAPH).files].map(([file, { stamp }]) => {
      return [file, stamp]
    })
  )
  return chooseFilesToLint(stampsOf(after), stored)
}

/** GRAPH without the files, as `getLintGraph` reads it once they are gone. */
function withoutFiles(...gone: string[]): LintGraph {
  const isThere = (file: string) => {
    return !gone.includes(file)
  }
  return {
    ...GRAPH,
    files: GRAPH.files.filter(isThere),
    imports: Object.fromEntries(
      Object.entries(GRAPH.imports)
        .filter(([file]) => {
          return isThere(file)
        })
        .map(([file, imported]) => {
          return [file, imported.filter(isThere)]
        })
    ),
    global: GRAPH.global.filter(isThere),
    repoFiles: GRAPH.repoFiles.filter(isThere),
  }
}

describe(getLintStamps.name, () => {
  it('should choose nothing when nothing changed', () => {
    expect(chosenAfterChangeOf(GRAPH)).toEqual([])
  })

  it('should choose a changed file that nothing imports, and nothing else', () => {
    expect(chosenAfterChangeOf(GRAPH, 'leaf.ts')).toEqual(['leaf.ts'])
  })

  it('should choose the files that import a changed file however deep, also by an import of types only', () => {
    expect(chosenAfterChangeOf(GRAPH, 'types.ts')).toEqual(['app.ts', 'util.ts', 'types.ts'])
  })

  it('should choose the files of the workspace whose package.json changed', () => {
    expect(chosenAfterChangeOf(GRAPH, 'package.json')).toEqual(['app.ts', 'util.ts', 'types.ts', 'leaf.ts'])
  })

  it('should choose every file when a global file, or a file it imports, changed', () => {
    expect(chosenAfterChangeOf(GRAPH, 'tsconfig.json')).toEqual(GRAPH.files)
    expect(chosenAfterChangeOf(GRAPH, 'rules.ts')).toEqual(GRAPH.files)
  })

  it('should choose a file whose imports on the way are not all known when any file of the repo changed', () => {
    const graph = { ...GRAPH, unknown: ['types.ts'] }
    expect(chosenAfterChangeOf(graph, 'README.md')).toEqual(['app.ts', 'util.ts', 'types.ts'])
  })

  it('should choose the files that imported a file that is gone, now with an import that does not resolve', () => {
    expect(chosenAfterRemovalOf({ ...withoutFiles('util.ts'), unknown: ['app.ts'] })).toEqual(['app.ts'])
  })

  it('should choose every file when a global file is gone', () => {
    expect(chosenAfterRemovalOf(withoutFiles('tsconfig.json'))).toEqual(GRAPH.files)
  })

  it('should choose a file when a file of the same name is added in another directory', () => {
    const before = { ...GRAPH, files: ['src/leaf.ts', 'src/app.ts'], imports: {} }
    const stored = Object.fromEntries(
      [...getLintStamps(before, String).files].map(([file, { stamp }]) => {
        return [file, stamp]
      })
    )
    const after = getLintStamps({ ...before, files: [...before.files, 'other/leaf.ts'] }, String)
    expect(chooseFilesToLint(after, stored)).toEqual(['src/leaf.ts', 'other/leaf.ts'])
  })

  it('should give the global files with what they import, and each file its dependencies, itself included', () => {
    const stamps = getLintStamps(GRAPH, String)
    expect(stamps.global).toEqual(['eslint.config.ts', 'rules.ts', 'tsconfig.json'])
    expect(stamps.files.get('util.ts')?.dependencies).toEqual([
      'eslint.config.ts',
      'package.json',
      'rules.ts',
      'tsconfig.json',
      'types.ts',
      'util.ts',
    ])
  })
})
