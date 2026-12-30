import type { Workspace } from '../workspaces/Workspace'
import type { WorkspacePackageJson } from '../workspaces/WorkspacePackageJson'
import { normalizePackagePath } from '../files/normalizePackagePath'
import path from 'node:path'
import upath from 'upath'

// The fields of a package.json whose strings name files of its directory, but
// for the list of what is published, which holds globs too
const PATH_FIELDS = [
  'bin',
  'browser',
  'exports',
  'imports',
  'main',
  'man',
  'module',
  'sideEffects',
  'types',
  'typings',
] as const
// What stands around a path in a script
const AROUND_A_PATH = /[\s"'`=;&|<>()\\]+/

/**
 * Whether a file is named by its path, whole: by a package.json, from its directory (a field, a script, and for an app
 * what its build copies into the package), or from the repo root by a script.
 */
export function createIsNamedByPath(
  workspaces: readonly Workspace[],
  root: {
    /** The one of the root. */
    readonly packageJson: WorkspacePackageJson
    /** The text of each script of the root's scripts directory. */
    readonly scripts: readonly string[]
  }
): (file: string) => boolean {
  const directories = [{ dir: '.', packageJson: root.packageJson }, ...workspaces.map(toDirectory)]
  const named = new Set([
    ...root.scripts.flatMap(pathsInScript),
    ...directories.flatMap(({ dir, packageJson }) => {
      return pathsNamedByPackageJson(dir, packageJson)
    }),
    ...workspaces.flatMap(pathsCopiedByBuild),
  ])
  const listings = directories.map(({ dir, packageJson }) => {
    return createIsListed(dir, stringsIn(packageJson.files))
  })
  return (file) => {
    return (
      named.has(file) ||
      listings.some((isListed) => {
        return isListed(file)
      })
    )
  }
}

function toDirectory({ path: dir, packageJson }: Workspace) {
  return { dir, packageJson }
}

// A script of a package.json can also go by the repo root, as the commands of
// devkit do
function pathsNamedByPackageJson(dir: string, packageJson: WorkspacePackageJson): string[] {
  const inFields = PATH_FIELDS.flatMap((field) => {
    return stringsIn(packageJson[field])
  })
  const inScripts = stringsIn(packageJson.scripts).flatMap(pathsInScript)
  const fromDirectory = [...inFields, ...inScripts].map((named) => {
    return upath.join(dir, normalizePackagePath(named))
  })
  return [...fromDirectory, ...inScripts]
}

function pathsInScript(script: string): string[] {
  return script.split(AROUND_A_PATH).filter(Boolean).map(normalizePackagePath)
}

// The keys of objects too: the browser field names files by them
function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value]
  }
  if (!value || typeof value !== 'object') {
    return []
  }
  return (Array.isArray(value) ? value : Object.entries(value).flat()).flatMap(stringsIn)
}

function pathsCopiedByBuild(workspace: Workspace): string[] {
  const copied = workspace.kind === 'app' ? workspace.buildOptions.options.copy : []
  return copied.map((file) => {
    return upath.join(workspace.path, file)
  })
}

// As npm reads the list of what is published: each entry a file, a directory
// or a glob, and one with `!` takes out what it matches
function createIsListed(dir: string, entries: readonly string[]): (file: string) => boolean {
  const toPattern = (entry: string) => {
    return upath.join(dir, normalizePackagePath(entry))
  }
  const isExclusion = (entry: string) => {
    return entry.startsWith('!')
  }
  const included = entries
    .filter((entry) => {
      return !isExclusion(entry)
    })
    .map(toPattern)
  const excluded = entries.filter(isExclusion).map((entry) => {
    return toPattern(entry.slice(1))
  })
  return (file) => {
    return isMatched(file, included) && !isMatched(file, excluded)
  }
}

// A pattern matches the file, or a directory that it is in
function isMatched(file: string, patterns: readonly string[]): boolean {
  const names = file.split('/')
  return names.some((_name, index) => {
    const part = names.slice(0, index + 1).join('/')
    return patterns.some((pattern) => {
      return path.posix.matchesGlob(part, pattern)
    })
  })
}
