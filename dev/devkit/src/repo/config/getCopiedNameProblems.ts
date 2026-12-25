import type { ConfigProblem } from './ConfigProblem'
import type { Tags } from '@bemoje/tags/Tags'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { isTagged } from '@bemoje/tags/isTagged'
import { loadTypescript } from '../graph/loadTypescript'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'

/** What is read of the JSON files that cannot import repo.config.ts. */
type JsonConfig = {
  workspaces?: unknown
  extends?: unknown
  exclude?: unknown
  compilerOptions?: { tsBuildInfoFile?: unknown; paths?: Record<string, unknown> }
}

/** A name that a file which cannot import repo.config.ts writes, and what repo.config.ts says it is. */
type Copy = { file: string; key: string; written: unknown; said: string; isSame: boolean }

/**
 * Where a file that cannot import repo.config.ts writes a name of it otherwise (README, Config), each a problem that
 * names the file, the key, what it writes and what repo.config.ts says. `platform-check` fails on them. The files:
 *
 * - package.json: its `workspaces` are the folders of `kinds`;
 * - tsconfig.json: it extends tsconfig.paths.json, keeps its build info in the cache, and leaves out the builds;
 * - tsconfig.paths.json: the path of each lib is its entry file;
 * - the tsconfig.json of each workspace: it extends that of the root;
 * - .gitignore: it leaves out the builds, the cache and the installed packages (the tag `ignored`);
 * - yarn.config.cjs: it loads yarn.config.ts, the rules of yarn constraints.
 *
 * @param tags - The tags of the repo (`getRepoTags`).
 */
export function getCopiedNameProblems(tags: Tags<string>): ConfigProblem[] {
  const copies = [
    ...copiesOfPackageJson(),
    ...copiesOfTsconfig(),
    ...copiesOfTsconfigPaths(),
    ...copiesOfWorkspaceTsconfigs(),
    ...copiesOfGitignore(tags),
    ...copiesOfYarnConfigLoader(),
  ]
  return copies
    .filter(({ isSame }) => {
      return !isSame
    })
    .map(({ file, key, written, said }) => {
      return {
        file,
        key,
        message: `${file}: ${key} is ${JSON.stringify(written)}, and ${repo.paths.repoConfig} says ${said}.`,
      }
    })
}

function copiesOfPackageJson(): Copy[] {
  const file = repo.paths.packageJson
  const written = readJson(file).workspaces
  const said = Object.values(repo.kinds).map((folder) => {
    return `${folder}/*`
  })
  const isSame =
    Array.isArray(written) &&
    written.length === said.length &&
    said.every((one) => {
      return written.includes(one)
    })
  return [{ file, key: 'workspaces', written, said: `${JSON.stringify(said)} (kinds)`, isSame }]
}

function copiesOfTsconfig(): Copy[] {
  const file = repo.paths.tsconfig
  const json = readJson(file)
  const extended = `./${repo.paths.tsconfigPaths}`
  const buildInfo = json.compilerOptions?.tsBuildInfoFile
  const exclude: unknown[] = Array.isArray(json.exclude) ? json.exclude : []
  const builds = [`**/${repo.workspace.build}/`, `**/${repo.paths.dist}/`]
  return [
    { file, key: 'extends', written: json.extends, said: extended, isSame: json.extends === extended },
    {
      file,
      key: 'compilerOptions.tsBuildInfoFile',
      written: buildInfo,
      said: `a file in ${repo.paths.cache}`,
      isSame: typeof buildInfo === 'string' && buildInfo.startsWith(`${repo.paths.cache}/`),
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
  const file = repo.paths.tsconfigPaths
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
        said: repo.paths.tsconfig,
        isSame: extended === repo.paths.tsconfig,
      },
    ]
  })
}

function copiesOfGitignore(tags: Tags<string>): Copy[] {
  const file = repo.paths.gitignore
  const folders = [
    repo.paths.dist,
    repo.paths.cache,
    repo.paths.nodeModules,
    `${repo.kinds.lib}/any/${repo.workspace.build}`,
  ]
  return folders.map((folder) => {
    return {
      file,
      key: folder,
      written: 'not ignored',
      said: 'that git ignores it',
      isSame: isTagged(tags, `${folder}/any`, 'ignored'),
    }
  })
}

function copiesOfYarnConfigLoader(): Copy[] {
  const file = repo.paths.yarnConfigLoader
  const written = fs.readFileSync(upath.join(getRepoRootDirpath(), file), 'utf8')
  const said = `require('./${repo.paths.yarnConfig}')`
  return [
    { file, key: 'require', written: written.trim().split('\n').at(-1), said, isSame: written.includes(said) },
  ]
}

/** A JSON file of the repo, comments allowed as TypeScript allows them; empty when it is not there. */
function readJson(file: string): JsonConfig {
  const ts = loadTypescript()
  return ts.readConfigFile(upath.join(getRepoRootDirpath(), file), ts.sys.readFile).config as JsonConfig
}
