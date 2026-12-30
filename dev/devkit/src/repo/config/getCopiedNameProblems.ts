import type { ConfigProblem } from './ConfigProblem'
import type { Tags } from '@bemoje/tags/Tags'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { isTagged } from '@bemoje/tags/isTagged'
import { loadTypescript } from '../graph/loadTypescript'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'

// What is read of the JSON files that cannot import the repo config
type JsonConfig = {
  'workspaces'?: unknown
  'scripts'?: Record<string, unknown>
  'extends'?: unknown
  'exclude'?: unknown
  'search.exclude'?: Record<string, unknown>
  'js/ts.preferences.autoImportSpecifierExcludeRegexes'?: unknown
  'compilerOptions'?: { tsBuildInfoFile?: unknown; paths?: Record<string, unknown> }
}

const VSCODE_SETTINGS = '.vscode/settings.json'

const GATES = ['precommit', 'prepush', 'prepublish']

// What the tools write, and nobody searches
const GENERATED_FOLDERS = [repo.root.dist, repo.root.cache, repo.root.nodeModules]

// A name that a file which cannot import the repo config writes, and what the
// config says it is
type Copy = { file: string; key: string; written: unknown; said: string; isSame: boolean }

/**
 * Where a file that cannot import the repo config writes a name of it otherwise, each a problem that
 * names the file, the key, what it writes and what the repo config says. The platform check fails on them. The files:
 *
 * - package.json: its list of workspaces is the folders of the kinds of workspace, its postinstall sets the folder of
 *   the git hooks, and each gate is handed the folder of the scripts;
 * - the TypeScript config of the root: it extends the one with the paths, keeps its build info in the cache, and leaves
 *   out the builds;
 * - the TypeScript config with the paths: the path of each lib is its entry file;
 * - the TypeScript config of each workspace: it extends that of the root;
 * - .gitignore: it leaves out the builds, the cache, the installed packages and the secrets;
 * - the settings of VS Code: the search leaves out the builds, the cache and the installed packages, and no import is
 *   suggested from a path in a folder of the root;
 * - the constraints file of Yarn: it loads the rules, which are written in TypeScript.
 */
export function getCopiedNameProblems(tags: Tags<string>): ConfigProblem[] {
  const copies = [
    ...copiesOfPackageJson(),
    ...copiesOfTsconfig(),
    ...copiesOfTsconfigPaths(),
    ...copiesOfWorkspaceTsconfigs(),
    ...copiesOfGitignore(tags),
    ...copiesOfYarnConfigLoader(),
    ...copiesOfVscodeSettings(),
  ]
  return copies
    .filter(({ isSame }) => {
      return !isSame
    })
    .map(({ file, key, written, said }) => {
      return {
        file,
        key,
        message: `${file}: ${key} is ${JSON.stringify(written)}, and ${repo.root.repoConfig} says ${said}.`,
      }
    })
}

function copiesOfPackageJson(): Copy[] {
  const file = repo.root.packageJson
  const { workspaces: written, scripts = {} } = readJson(file)
  const said = Object.values(repo.kinds).map((folder) => {
    return `${folder}/*`
  })
  const isSame =
    Array.isArray(written) &&
    written.length === said.length &&
    said.every((one) => {
      return written.includes(one)
    })
  return [
    { file, key: 'workspaces', written, said: `${JSON.stringify(said)} (kinds)`, isSame },
    copyOfScript('postinstall', scripts.postinstall, `core.hooksPath ${repo.root.githooks}`),
    ...GATES.map((gate) => {
      return copyOfScript(gate, scripts[gate], `--scripts ${repo.root.scripts} ${gate}`)
    }),
  ]
}

// A script of the root package.json that has the words in it
function copyOfScript(name: string, written: unknown, said: string): Copy {
  const isSame = typeof written === 'string' && ` ${written} `.includes(` ${said} `)
  return { file: repo.root.packageJson, key: `scripts.${name}`, written, said, isSame }
}

function copiesOfTsconfig(): Copy[] {
  const file = repo.root.tsconfig
  const json = readJson(file)
  const extended = `./${repo.root.tsconfigPaths}`
  const buildInfo = json.compilerOptions?.tsBuildInfoFile
  const exclude: unknown[] = Array.isArray(json.exclude) ? json.exclude : []
  const builds = [`**/${repo.workspace.build}/`, `**/${repo.root.dist}/`]
  return [
    { file, key: 'extends', written: json.extends, said: extended, isSame: json.extends === extended },
    {
      file,
      key: 'compilerOptions.tsBuildInfoFile',
      written: buildInfo,
      said: `a file in ${repo.root.caches.tsc}`,
      isSame: typeof buildInfo === 'string' && buildInfo.startsWith(`${repo.root.caches.tsc}/`),
    },
    ...builds.map((glob) => {
      return {
        file,
        key: 'exclude',
        written: exclude,
        said: `the builds, ${glob}`,
        isSame: exclude.includes(glob),
      }
    }),
  ]
}

function copiesOfTsconfigPaths(): Copy[] {
  const file = repo.root.tsconfigPaths
  const paths = readJson(file).compilerOptions?.paths ?? {}
  const entry = `/${repo.workspace.src}/${repo.workspace.entry.lib}`
  return Object.entries(paths).map(([name, targets]) => {
    const target = [targets].flat()[0]
    return {
      file,
      key: `compilerOptions.paths.${name}`,
      written: targets,
      said: `the entry of a lib, ./<lib>${entry}`,
      isSame: typeof target === 'string' && target.endsWith(entry),
    }
  })
}

function copiesOfWorkspaceTsconfigs(): Copy[] {
  return getWorkspaces().flatMap((ws) => {
    const file = upath.join(ws.path, repo.workspace.tsconfig)
    const json = readJson(file)
    if (json.extends === undefined) {
      return []
    }
    const extended = upath.join(ws.path, String(json.extends))
    return [
      {
        file,
        key: 'extends',
        written: json.extends,
        said: repo.root.tsconfig,
        isSame: extended === repo.root.tsconfig,
      },
    ]
  })
}

function copiesOfGitignore(tags: Tags<string>): Copy[] {
  const file = repo.root.gitignore
  const folders = [...GENERATED_FOLDERS, `${repo.kinds.lib}/any/${repo.workspace.build}`]
  const copyOf = (key: string, path: string): Copy => {
    return {
      file,
      key,
      written: 'not ignored',
      said: 'that git ignores it',
      isSame: isTagged(tags, path, 'ignored'),
    }
  }
  return [
    ...folders.map((folder) => {
      return copyOf(folder, `${folder}/any`)
    }),
    copyOf(repo.root.env, repo.root.env),
  ]
}

function copiesOfYarnConfigLoader(): Copy[] {
  const file = repo.root.yarnConfigLoader
  const written = fs.readFileSync(upath.join(getRepoRootDirpath(), file), 'utf8')
  const said = `require('./${repo.root.yarnConfig}')`
  return [
    { file, key: 'require', written: written.trim().split('\n').at(-1), said, isSame: written.includes(said) },
  ]
}

function copiesOfVscodeSettings(): Copy[] {
  const file = VSCODE_SETTINGS
  const settings = readJson(file)
  const search = settings['search.exclude'] ?? {}
  const importPatterns = settings['js/ts.preferences.autoImportSpecifierExcludeRegexes']
  const folders = `^(${[...Object.values(repo.kinds), repo.root.nodeModules].join('|')})/`
  return [
    ...GENERATED_FOLDERS.map((folder) => {
      const written = search[`${folder}/`]
      return {
        file,
        key: `search.exclude.${folder}/`,
        written,
        said: 'that it is generated: true',
        isSame: written === true,
      }
    }),
    {
      file,
      key: 'js/ts.preferences.autoImportSpecifierExcludeRegexes',
      written: importPatterns,
      said: `${folders} (kinds)`,
      isSame: Array.isArray(importPatterns) && importPatterns.includes(folders),
    },
  ]
}

// Comments are allowed, as TypeScript allows them; empty when there is no file
function readJson(file: string): JsonConfig {
  const ts = loadTypescript()
  return ts.readConfigFile(upath.join(getRepoRootDirpath(), file), ts.sys.readFile).config as JsonConfig
}
