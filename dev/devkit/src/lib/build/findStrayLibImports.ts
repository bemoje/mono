import repo from '../../../../../repo.config.ts'
import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { isOutsideDirectory } from '../../repo/files/isOutsideDirectory'
import { loadTypescript } from '../../repo/graph/loadTypescript'
import type ts from 'typescript'
import upath from 'upath'

const RESOLUTION_HOST: Readonly<ts.ModuleResolutionHost> = {
  fileExists: (path) => {
    return fs.existsSync(path) && fs.statSync(path).isFile()
  },
  readFile: (path) => {
    return fs.readFileSync(path, 'utf8')
  },
}

/**
 * The imports by a path that lead out of the directory of a lib, from its index and however deep, a line each: by the path
 * itself or by a link. Imports of types are among them, which the bundle of the code does not have and the bundled
 * declaration file does: that one is made by a bundler that takes no plugin.
 */
export function findStrayLibImports(workspace: Workspace): string[] {
  const directory = realPathOf(workspace.absolute(workspace.path))
  const seen = new Set<string>()
  const strays: string[] = []
  const visit = (file: string) => {
    seen.add(file)
    for (const { specifier, target } of listPathImports(file)) {
      if (isOutsideDirectory(upath.relative(directory, target))) {
        strays.push(`${file} imports "${specifier}", which is ${target}: outside the directory of the lib.`)
      } else if (!seen.has(target)) {
        visit(target)
      }
    }
  }
  visit(realPathOf(workspace.absolute(upath.join(workspace.srcDir, repo.workspace.entry.lib))))
  return strays
}

// What a file imports by a path, resolved as the compiler does. What it does
// not find is left to the bundler, which fails on it.
function listPathImports(file: string): { specifier: string; target: string }[] {
  const typescript = loadTypescript()
  const options: ts.CompilerOptions = {
    module: typescript.ModuleKind.ESNext,
    moduleResolution: typescript.ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    allowJs: true,
    resolveJsonModule: true,
  }
  return typescript
    .preProcessFile(fs.readFileSync(file, 'utf8'), true, true)
    .importedFiles.filter(({ fileName }) => {
      return fileName.startsWith('.') || upath.isAbsolute(fileName)
    })
    .flatMap(({ fileName: specifier }) => {
      const { resolvedModule } = typescript.resolveModuleName(specifier, file, options, RESOLUTION_HOST)
      return resolvedModule ? [{ specifier, target: realPathOf(resolvedModule.resolvedFileName) }] : []
    })
}

function realPathOf(path: string): string {
  return upath.toUnix(fs.realpathSync.native(path))
}
