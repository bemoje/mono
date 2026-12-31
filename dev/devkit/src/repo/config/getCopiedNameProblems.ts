import type { ConfigProblem } from './ConfigProblem'
import type { Tags } from '@bemoje/tags/Tags'
import fs from 'fs-extra'
import { PLAYGROUND_SRC } from '../workspaces/PLAYGROUND_SRC'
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
  'json.schemas'?: { fileMatch?: unknown }[]
  'compilerOptions'?: { tsBuildInfoFile?: unknown; paths?: Record<string, unknown> }
  'plansDirectory'?: unknown
  'hooks'?: Record<string, { hooks: { command?: unknown }[] }[]>
}

// What the tools write, and nobody searches
const GENERATED_DIRECTORIES = [repo.root.dist, repo.root.cache, repo.root.nodeModules] as const

// A name that a file which cannot import the repo config writes, and what the
// config says it is
type Copy = { file: string; key: string; written: unknown; said: string; isSame: boolean }

/**
 * Where a file that cannot import the repo config writes a name of it otherwise, each a problem that
 * names the file, the key, what it writes and what the repo config says. The platform check fails on them. The files:
 *
 * - package.json: its list of workspaces is the directories of the kinds of workspace, its postinstall sets the directory of
 *   the git hooks, and its work and dk scripts start the work app and devkit;
 * - the TypeScript config of the root: it extends the one with the paths, keeps its build info in the cache, and leaves
 *   out the builds, the playground and the temp files;
 * - the TypeScript config with the paths: the path of each lib is its entry file;
 * - the TypeScript config of each workspace: it extends that of the root;
 * - .gitignore: it leaves out the builds, the cache, the installed packages, the secrets, and what is a git repo or a
 *   checkout of its own;
 * - the settings of VS Code: the search leaves out what tools write, no import is suggested from a path in a directory of
 *   the root, and the schemas are of the config files;
 * - the config of Yarn: it loads the plugin;
 * - the constraints file of Yarn: it loads the rules, which are written in TypeScript;
 * - the settings of Claude Code: the plans are kept with the works, and every hook starts the entry of the hooks.
 */
export function getCopiedNameProblems(tags: Tags<string>): ConfigProblem[] {
  const copies = [
    ...copiesOfPackageJson(),
    ...copiesOfTsconfig(),
    ...copiesOfTsconfigPaths(),
    ...copiesOfWorkspaceTsconfigs(),
    ...copiesOfGitignore(tags),
    ...copiesOfYarnrc(),
    ...copiesOfYarnConfigLoader(),
    ...copiesOfVscodeSettings(),
    ...copiesOfClaudeSettings(),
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
  const said = Object.values(repo.kinds).map((directory) => {
    return `${directory}/*`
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
    copyOfScript('work', scripts.work, repo.root.workApp),
    copyOfScript('dk', scripts.dk, repo.root.devkit),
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
  const leftOut = [
    `**/${repo.workspace.build}/`,
    `**/${repo.root.dist}/`,
    `**/${repo.root.playground}/`,
    repo.tags.temp,
  ]
  return [
    { file, key: 'extends', written: json.extends, said: extended, isSame: json.extends === extended },
    {
      file,
      key: 'compilerOptions.tsBuildInfoFile',
      written: buildInfo,
      said: `a file in ${repo.root.caches.tsc}`,
      isSame: typeof buildInfo === 'string' && buildInfo.startsWith(`${repo.root.caches.tsc}/`),
    },
    ...leftOut.map((glob) => {
      return {
        file,
        key: 'exclude',
        written: exclude,
        said: `that it has ${glob}`,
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
  const directories = [
    ...GENERATED_DIRECTORIES,
    `${repo.kinds.lib}/any/${repo.workspace.build}`,
    repo.root.exampleRuns,
    repo.root.works,
    repo.root.worktrees,
    PLAYGROUND_SRC,
  ]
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
    ...directories.map((directory) => {
      return copyOf(directory, `${directory}/any`)
    }),
    copyOf(repo.root.env, repo.root.env),
  ]
}

function copiesOfYarnrc(): Copy[] {
  const file = repo.root.yarnrc
  const written = Array.from(readText(file).matchAll(/^\s*- path: (\S+)\s*$/gm), ([, path]) => {
    return path
  })
  const said = `./${repo.root.yarnPlugin}`
  return [{ file, key: 'plugins', written, said, isSame: written.includes(said) }]
}

function copiesOfYarnConfigLoader(): Copy[] {
  const file = repo.root.yarnConfigLoader
  const written = readText(file)
  const said = `require('./${repo.root.yarnConfig}')`
  return [
    { file, key: 'require', written: written.trim().split('\n').at(-1), said, isSame: written.includes(said) },
  ]
}

function copiesOfVscodeSettings(): Copy[] {
  const settings = readJson(repo.root.vscodeSettings)
  return [
    ...copiesOfSearchExclude(settings['search.exclude'] ?? {}),
    copyOfImportPattern(settings['js/ts.preferences.autoImportSpecifierExcludeRegexes']),
    ...copiesOfSchemas(settings['json.schemas'] ?? []),
  ]
}

function copiesOfSearchExclude(search: Readonly<Record<string, unknown>>): Copy[] {
  const directories = [...GENERATED_DIRECTORIES, repo.root.yarnDirectory, repo.root.worktrees]
  const globs = [
    ...directories.map((directory) => {
      return `${directory}/`
    }),
    repo.root.lockfile,
    `**/${repo.workspace.changelog}`,
  ]
  return globs.map((glob) => {
    const written = search[glob]
    return {
      file: repo.root.vscodeSettings,
      key: `search.exclude.${glob}`,
      written,
      said: 'that a tool writes it: true',
      isSame: written === true,
    }
  })
}

function copyOfImportPattern(written: unknown): Copy {
  const said = `^(${[...Object.values(repo.kinds), repo.root.nodeModules].join('|')})/`
  return {
    file: repo.root.vscodeSettings,
    key: 'js/ts.preferences.autoImportSpecifierExcludeRegexes',
    written,
    said: `${said} (kinds)`,
    isSame: Array.isArray(written) && written.includes(said),
  }
}

function copiesOfSchemas(schemas: readonly { fileMatch?: unknown }[]): Copy[] {
  const written = schemas.flatMap(({ fileMatch }) => {
    return fileMatch
  })
  return [repo.root.packageJson, repo.root.tsconfig, repo.root.tsconfigPaths].map((said) => {
    return {
      file: repo.root.vscodeSettings,
      key: 'json.schemas',
      written,
      said,
      isSame: written.includes(said),
    }
  })
}

function copiesOfClaudeSettings(): Copy[] {
  const file = repo.root.claudeSettings
  const { plansDirectory, hooks = {} } = readJson(file)
  const plans = `${repo.root.works}/plans`
  return [
    { file, key: 'plansDirectory', written: plansDirectory, said: plans, isSame: plansDirectory === plans },
    ...copiesOfHookCommands(hooks),
  ]
}

function copiesOfHookCommands(hooks: Readonly<NonNullable<JsonConfig['hooks']>>): Copy[] {
  return Object.entries(hooks).flatMap(([event, matchers]) => {
    return matchers.flatMap(({ hooks: ofMatcher }, matcher) => {
      return ofMatcher.map(({ command }, index) => {
        return copyOfHookCommand(`hooks.${event}[${matcher}].hooks[${index}].command`, command)
      })
    })
  })
}

function copyOfHookCommand(key: string, written: unknown): Copy {
  const hook = repo.root.workHook
  const isSame = typeof written === 'string' && written.includes(` ${hook} `)
  return { file: repo.root.claudeSettings, key, written, said: `that it starts ${hook}`, isSame }
}

function readText(file: string): string {
  return fs.readFileSync(upath.join(getRepoRootDirpath(), file), 'utf8')
}

// Comments are allowed, as TypeScript allows them; empty when there is no file
function readJson(file: string): JsonConfig {
  const ts = loadTypescript()
  return ts.readConfigFile(upath.join(getRepoRootDirpath(), file), ts.sys.readFile).config as JsonConfig
}
