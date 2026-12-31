import repo from '../../../../../repo.config.ts'
import type { NodeTie } from './NodeTie'
import fs from 'fs-extra'
import { getDependencyName } from '../../repo/packages/getDependencyName'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getTypesPackageName } from '../../repo/packages/getTypesPackageName'
import { isExampleFile } from '../../repo/files/isExampleFile'
import { splitNodeModulesPath } from '../../repo/packages/splitNodeModulesPath'
import ts from 'typescript'
import upath from 'upath'

const NODE_TYPES = `/${repo.root.nodeModules}/${getTypesPackageName('node')}/`

// The compiler options of the repo are changed to these: no node's types, the
// globals of a browser's worker
const WITHOUT_NODE: Readonly<ts.CompilerOptions> = {
  types: [],
  lib: ['lib.esnext.d.ts', 'lib.webworker.d.ts'],
  noEmit: true,
  incremental: false,
  tsBuildInfoFile: undefined,
}

/**
 * Typechecks the published source files of the given libs without node's types: with the compiler options of the
 * compiler config in the repo root, but `types: []` and `lib: esnext + webworker`. Each diagnostic in a lib's own file
 * is a `'typecheck'` tie of that lib.
 *
 * The result holds only as long as no file of node's types gets into the program: one import of a package whose types
 * reference them loads them for the whole program, and every error goes away. So when they are loaded, each lib is
 * typechecked by itself, in the order of their imports. A lib whose own program loads them gets a `'node-types'` tie
 * instead. A lib that imports a lib tied this way gets nothing here: it is tied through that lib.
 *
 * @returns The ties of each of the given libs, by name.
 * @throws If the compiler options are not valid, rather than trust the typecheck.
 */
export function typecheckWithoutNode(
  /** Has to hold every lib that one of them imports from. */
  libs: readonly string[],
  /** The published source files of each lib, by path relative to the root. */
  filesOf: ReadonlyMap<string, string[]>,
  /** The libs each lib imports from. */
  importsOf: ReadonlyMap<string, Set<string>>
): Map<string, NodeTie[]> {
  const root = getRepoRootDirpath()
  const tsConfigPath = upath.join(root, repo.root.tsconfig)
  const { config, error } = fs.existsSync(tsConfigPath)
    ? ts.readConfigFile(tsConfigPath, ts.sys.readFile)
    : { config: {}, error: undefined }
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, root, undefined, tsConfigPath)
  const options = { ...parsed.options, ...WITHOUT_NODE }

  // The files are parsed once for all the programs
  const host = ts.createCompilerHost(options)
  const parsedFiles = new Map<string, ts.SourceFile | undefined>()
  const getSourceFile = host.getSourceFile.bind(host)
  host.getSourceFile = (fileName, languageVersion, ...rest) => {
    if (!parsedFiles.has(fileName)) {
      parsedFiles.set(
        fileName,
        // The link to an example brings it in, and it may use what node has
        isExampleFile(fileName)
          ? ts.createSourceFile(fileName, 'export {}', languageVersion)
          : getSourceFile(fileName, languageVersion, ...rest)
      )
    }
    return parsedFiles.get(fileName)
  }
  const createProgram = (ofLibs: readonly string[]) => {
    return ts.createProgram({
      rootNames: ofLibs.flatMap((lib) => {
        return filesOf.get(lib)!.map((file) => {
          return upath.join(root, file)
        })
      }),
      options,
      host,
    })
  }

  const diagnose = (program: ts.Program, lib: string): NodeTie[] => {
    return filesOf.get(lib)!.flatMap((file) => {
      const sourceFile = program.getSourceFile(upath.join(root, file))!
      return [...program.getSyntacticDiagnostics(sourceFile), ...program.getSemanticDiagnostics(sourceFile)].map(
        (diagnostic) => {
          return {
            kind: 'typecheck' as const,
            file,
            line: sourceFile.getLineAndCharacterOfPosition(diagnostic.start!).line + 1,
            message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
          }
        }
      )
    })
  }

  // The packages and files of the repo that reference node's types, or
  // undefined when they are not loaded
  const nodeTypesReferrers = (program: ts.Program): string[] | undefined => {
    const files = program.getSourceFiles().filter((file) => {
      return !file.fileName.includes(NODE_TYPES)
    })
    if (files.length === program.getSourceFiles().length) {
      return undefined
    }
    const referrers = files
      .filter((file) => {
        return (
          file.typeReferenceDirectives.some((reference) => {
            return reference.fileName === 'node'
          }) ||
          file.referencedFiles.some((reference) => {
            return upath.resolve(upath.dirname(file.fileName), reference.fileName).includes(NODE_TYPES)
          })
        )
      })
      .map(({ fileName }) => {
        const installed = splitNodeModulesPath(fileName)
        return installed ? getDependencyName(installed[1]) : upath.relative(root, fileName)
      })
    return [...new Set(referrers)].sort()
  }

  const all = createProgram(libs)
  const problems = [error, ...parsed.errors, ...all.getOptionsDiagnostics(), ...all.getGlobalDiagnostics()]
    .filter((diagnostic) => {
      return diagnostic !== undefined
    })
    .map((diagnostic) => {
      return ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
    })
  if (problems.length) {
    throw new Error(`The typecheck without node's types cannot run:\n${problems.join('\n')}`)
  }
  if (!nodeTypesReferrers(all)) {
    return new Map(
      libs.map((lib) => {
        return [lib, diagnose(all, lib)]
      })
    )
  }

  // Each lib after the libs it imports from, so that one that imports a tied
  // lib is known to be tied through it
  const ordered = new Set<string>()
  const visited = new Set<string>()
  const visit = (lib: string) => {
    if (!visited.has(lib)) {
      visited.add(lib)
      importsOf.get(lib)!.forEach(visit)
      ordered.add(lib)
    }
  }
  libs.forEach(visit)

  const ties = new Map<string, NodeTie[]>()
  for (const lib of ordered) {
    if (
      [...importsOf.get(lib)!].some((other) => {
        return ties.get(other)?.length
      })
    ) {
      ties.set(lib, [])
      continue
    }
    const program = createProgram([lib])
    const referrers = nodeTypesReferrers(program)
    ties.set(lib, referrers ? [{ kind: 'node-types', referrers }] : diagnose(program, lib))
  }
  return new Map(
    libs.map((lib) => {
      return [lib, ties.get(lib)!]
    })
  )
}
