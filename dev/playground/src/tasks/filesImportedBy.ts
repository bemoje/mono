/**
 * The tool's own way to find the files a task's file imports (design 7.3): a function that is given one file and
 * returns every file it imports, directly or through other files. A task's input hash covers them all, so that a change
 * to any of them runs the task again. Simple on purpose, so that the tool works alone; a repository whose imports it
 * cannot follow (path aliases, for one) hands in its own function of the same type (`createRunner`'s
 * `filesImportedBy`).
 *
 * What it follows: `import ... from '<path>'`, `import '<path>'`, `export ... from '<path>'` and `import('<path>')`
 * with the path written as a string, relative (`./`, `../`) or absolute, resolved to a file as written, with `.ts`,
 * `.tsx`, `.mts`, `.js` or `.mjs` added, `.js` written for `.ts`, or as a folder's `index`.
 *
 * Its limits, each a file whose change it does not see, so a task's input hash does not change with it: a package (a
 * bare name: `node:fs`, `vitest`, the code in node_modules; name its lockfile in `inputFiles` to follow its version), a
 * path alias of a tsconfig (`@/x`), an import whose path is computed, `require`, and a file a task opens at run time
 * (that one is what `inputFiles` is for). It reads the text, not the syntax tree: an import in a comment or a string
 * counts too, which only makes an input hash cover more.
 */
import fs from 'node:fs'
import path from 'node:path'

/**
 * A function that is given one file and returns every file it imports, directly or through other files: absolute paths,
 * the file itself first, then each file once. A task's input hash covers them all.
 */
export type FilesImportedBy = (file: string) => readonly string[]

const IMPORT_PATTERN =
  /\b(?:import|export)\s[^;'"`]*?\bfrom\s*(['"])([^'"]+)\1|\bimport\s*(['"])([^'"]+)\3|\bimport\s*\(\s*(['"])([^'"]+)\5\s*\)/g
const EXTENSIONS_TRIED = ['', '.ts', '.tsx', '.mts', '.js', '.mjs']

/** The files that the relative or absolute import paths written in `file` (whose text is `text`) name, resolved. */
export function directImportsOf(file: string, text: string): string[] {
  const importedFiles: string[] = []
  for (const match of text.matchAll(IMPORT_PATTERN)) {
    const specifier = match[2] ?? match[4] ?? match[6]
    if (!specifier || !(specifier.startsWith('.') || path.isAbsolute(specifier))) {
      continue
    }
    const resolved = resolveImport(path.resolve(path.dirname(file), specifier))
    if (resolved) {
      importedFiles.push(resolved)
    }
  }
  return importedFiles
}

function isFile(candidate: string): boolean {
  try {
    return fs.statSync(candidate).isFile()
  } catch {
    return false
  }
}

function resolveImport(base: string): string | undefined {
  const candidates = [
    ...EXTENSIONS_TRIED.map((extension) => `${base}${extension}`),
    ...(/\.m?js$/.test(base) ? [base.replace(/\.(m?)js$/, '.$1ts')] : []),
    ...EXTENSIONS_TRIED.slice(1).map((extension) => path.join(base, `index${extension}`)),
  ]
  return candidates.find(isFile)
}

/**
 * Makes the tool's own `FilesImportedBy`, which follows relative imports written as strings; it reads each file once.
 */
export function followRelativeImports(): FilesImportedBy {
  const directImportsByFile = new Map<string, readonly string[]>()
  const directImportsOfCached = (file: string): readonly string[] => {
    const cached = directImportsByFile.get(file)
    if (cached) {
      return cached
    }
    let text = ''
    try {
      text = fs.readFileSync(file, 'utf8')
    } catch {
      // A file that cannot be read imports nothing; its hash says it is missing
    }
    const importedFiles = directImportsOf(file, text)
    directImportsByFile.set(file, importedFiles)
    return importedFiles
  }
  return (file) => {
    const reachedFiles = [path.resolve(file)]
    const visited = new Set(reachedFiles)
    for (let i = 0; i < reachedFiles.length; i++) {
      for (const importedFile of directImportsOfCached(reachedFiles[i] ?? '')) {
        if (!visited.has(importedFile)) {
          visited.add(importedFile)
          reachedFiles.push(importedFile)
        }
      }
    }
    return reachedFiles
  }
}
