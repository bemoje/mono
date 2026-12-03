import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { DevkitCommandTemplates } from './defineRepoConfig'
import type { DevkitConfig } from './defineRepoConfig'
import type { DevkitFileTemplates } from './defineRepoConfig'
import type { RepoConfig } from './defineRepoConfig'
import { RepoRootFile } from './RepoRootFile'
import type { RepoToolFiles } from './defineRepoConfig'
import type { RepoVitestGlobs } from './defineRepoConfig'
import { SemanticExtnamePrefix } from '../extname/SemanticExtnamePrefix'

// The keys that the check knows are those of the types: one that the type has and the list not, or the other way
// round, does not compile
const keysOf = <T>(keys: Record<keyof T, true>) => Object.keys(keys)
const CONFIG_KEYS = keysOf<RepoConfig>({
  configFiles: true,
  semanticExtnamePrefixes: true,
  tools: true,
  devkit: true,
})
const CONFIG_FILES_KEYS = keysOf<RepoConfig['configFiles']>({ root: true, workspace: true })
const TOOLS_KEYS = keysOf<RepoConfig['tools']>({
  eslint: true,
  prettier: true,
  knip: true,
  typescript: true,
  vitest: true,
})
const TOOL_FILES_KEYS = keysOf<RepoToolFiles>({ files: true, ignoredBy: true, configuredBy: true })
const TYPESCRIPT_KEYS = keysOf<RepoConfig['tools']['typescript']>({ projects: true, configuredBy: true })
const VITEST_KEYS = keysOf<RepoConfig['tools']['vitest']>({ configuredBy: true, tests: true, coverage: true })
const VITEST_GLOBS_KEYS = keysOf<RepoVitestGlobs>({ include: true, exclude: true })
const DEVKIT_KEYS = keysOf<DevkitConfig>({ templates: true })
const TEMPLATES_KEYS = keysOf<NonNullable<DevkitConfig['templates']>>({ files: true, commands: true })
// A template of a JSON file is the value it holds; one of a text file, its lines
const FILE_TEMPLATE_KINDS: Record<keyof DevkitFileTemplates, 'json' | 'lines'> = {
  packageJson: 'json',
  tsup: 'lines',
  readmeMd: 'lines',
  tsconfigJson: 'json',
  indexTs: 'lines',
}
const COMMAND_TEMPLATES_KEYS = keysOf<DevkitCommandTemplates>({ openFileInIDE: true })
const PREFIXES: string[] = Object.values(SemanticExtnamePrefix)

/** A key of an object that is not there: the empty value of its kind, where a key that has to be there is a problem. */
type Presence = 'required' | 'optional'

/**
 * Checks the default export of a repo.config.ts (`RepoConfig`), as it is loaded, and gives what devkit can take of it.
 * It never throws. A key that this version of devkit does not know is left out, and a value of the wrong form, or a
 * key that has to be there and is not, is taken as empty (no files, no globs, no settings): each is a problem that
 * names the file and the key (`ConfigProblem`), and the command goes on with the rest. A key that a tool's
 * `configuredBy` names and is no key of `configFiles`, and an ignore file that its `ignoredBy` names and is no config
 * file of the root, are left out in the same way: `defineRepoConfig` makes both an error of the type already.
 *
 * @param value - The default export; undefined when the file has none.
 * @param file - The file, as a path from the root: what a problem names.
 */
export function parseRepoConfig(
  value: unknown,
  file: string = RepoRootFile.repoConfig
): { config: RepoConfig; problems: ConfigProblem[] } {
  const problems: ConfigProblem[] = []
  const problem = (key: string, text: string) => problems.push({ file, key, message: `${file}: ${text}` })
  if (value === undefined) {
    problem(
      'default',
      'it has no default export (export default defineRepoConfig({ ... })). devkit takes none of it.'
    )
    return { config: parseRepoConfig({}).config, problems }
  }

  // The keys of an object, without the unknown ones when `known` names them, each unknown one a problem. Empty, and a
  // problem, when it is not an object, or not there and required.
  const objectAt = (
    at: unknown,
    key: string,
    presence: Presence,
    known?: readonly string[]
  ): Record<string, unknown> => {
    if (at === undefined && presence === 'optional') {
      return {}
    }
    if (!at || typeof at !== 'object' || Array.isArray(at)) {
      problem(key, `${key} has to be an object. devkit takes it as empty.`)
      return {}
    }
    return Object.fromEntries(
      Object.entries(at).filter(([name]) => {
        const isKnown = !known || known.includes(name)
        if (!isKnown) {
          problem(
            `${key}.${name}`,
            `${key}.${name} is unknown to this version of devkit, which leaves it out. It knows: ${known.join(', ')}.`
          )
        }
        return isKnown
      })
    )
  }
  // A list of strings. Empty, and a problem, when it is not one or not there.
  const stringsAt = (at: unknown, key: string): string[] => {
    if (!Array.isArray(at) || !at.every((item) => typeof item === 'string')) {
      problem(key, `${key} has to be a list of strings. devkit takes it as empty.`)
      return []
    }
    return at
  }
  // The names of a list that are among those allowed, each other one a problem
  const namesAt = (at: unknown, key: string, allowed: readonly string[], what: string): string[] =>
    stringsAt(at, key).filter((name) => {
      if (!allowed.includes(name)) {
        problem(key, `${key} names ${JSON.stringify(name)}, which is no ${what}, so it is left out.`)
      }
      return allowed.includes(name)
    })

  const top = objectAt(value, 'default export', 'required', CONFIG_KEYS)

  const configFilesAt = objectAt(top.configFiles, 'configFiles', 'required', CONFIG_FILES_KEYS)
  const configFilesOf = (where: 'root' | 'workspace') =>
    Object.fromEntries(
      Object.entries(objectAt(configFilesAt[where], `configFiles.${where}`, 'required')).flatMap(([key, names]) =>
        names === undefined ? [] : [[key, stringsAt(names, `configFiles.${where}.${key}`)]]
      )
    ) as Record<string, string[]>
  const configFiles = { root: configFilesOf('root'), workspace: configFilesOf('workspace') }
  // The root package.json and repo.config.ts are config files of every repo (`getConfigFileNamesByKey`)
  const keys = [
    ...new Set(['package', 'repo', ...Object.keys(configFiles.root), ...Object.keys(configFiles.workspace)]),
  ]
  const rootFiles = Object.values(configFiles.root).flat()
  const configuredByAt = (at: unknown, key: string) => namesAt(at, key, keys, 'key of configFiles')

  const prefixesAt = objectAt(top.semanticExtnamePrefixes, 'semanticExtnamePrefixes', 'required', PREFIXES)
  const semanticExtnamePrefixes = Object.fromEntries(
    Object.entries(prefixesAt).filter(([prefix, meaning]) => {
      if (typeof meaning !== 'string') {
        problem(
          `semanticExtnamePrefixes.${prefix}`,
          `semanticExtnamePrefixes.${prefix} has to be a string. devkit leaves it out.`
        )
      }
      return typeof meaning === 'string'
    })
  ) as RepoConfig['semanticExtnamePrefixes']

  const toolsAt = objectAt(top.tools, 'tools', 'required', TOOLS_KEYS)
  const toolFilesOf = (name: 'eslint' | 'prettier' | 'knip'): RepoToolFiles => {
    const key = `tools.${name}`
    const at = objectAt(toolsAt[name], key, 'required', TOOL_FILES_KEYS)
    return {
      files: stringsAt(at.files, `${key}.files`),
      ignoredBy: namesAt(
        at.ignoredBy,
        `${key}.ignoredBy`,
        rootFiles,
        'config file of the root (configFiles.root)'
      ),
      configuredBy: configuredByAt(at.configuredBy, `${key}.configuredBy`),
    }
  }
  const typescriptAt = objectAt(toolsAt.typescript, 'tools.typescript', 'required', TYPESCRIPT_KEYS)
  const vitestAt = objectAt(toolsAt.vitest, 'tools.vitest', 'required', VITEST_KEYS)
  const vitestGlobsOf = (name: 'tests' | 'coverage'): RepoVitestGlobs => {
    const key = `tools.vitest.${name}`
    const at = objectAt(vitestAt[name], key, 'required', VITEST_GLOBS_KEYS)
    return { include: stringsAt(at.include, `${key}.include`), exclude: stringsAt(at.exclude, `${key}.exclude`) }
  }
  const tools: RepoConfig['tools'] = {
    eslint: toolFilesOf('eslint'),
    prettier: toolFilesOf('prettier'),
    knip: toolFilesOf('knip'),
    typescript: {
      projects: stringsAt(typescriptAt.projects, 'tools.typescript.projects'),
      configuredBy: configuredByAt(typescriptAt.configuredBy, 'tools.typescript.configuredBy'),
    },
    vitest: {
      configuredBy: configuredByAt(vitestAt.configuredBy, 'tools.vitest.configuredBy'),
      tests: vitestGlobsOf('tests'),
      coverage: vitestGlobsOf('coverage'),
    },
  }

  // devkit's settings, where the repo has them: each one it cannot take is the built-in one
  const devkitOf = (): DevkitConfig => {
    const devkitAt = objectAt(top.devkit, 'devkit', 'optional', DEVKIT_KEYS)
    const templatesAt = objectAt(devkitAt.templates, 'devkit.templates', 'optional', TEMPLATES_KEYS)
    const filesAt = objectAt(
      templatesAt.files,
      'devkit.templates.files',
      'optional',
      Object.keys(FILE_TEMPLATE_KINDS)
    ) as Partial<Record<keyof DevkitFileTemplates, unknown>>
    const files = Object.fromEntries(
      Object.entries(filesAt).filter(([name, template]) => {
        const key = `devkit.templates.files.${name}`
        const isLines = FILE_TEMPLATE_KINDS[name as keyof DevkitFileTemplates] === 'lines'
        const isValid = isLines
          ? Array.isArray(template) && template.every((line) => typeof line === 'string')
          : !!template && typeof template === 'object' && !Array.isArray(template)
        if (!isValid) {
          problem(
            key,
            `${key} has to be ${isLines ? 'a list of strings, its lines' : 'an object'}. devkit takes the built-in one.`
          )
        }
        return isValid
      })
    )
    const commandsAt = objectAt(
      templatesAt.commands,
      'devkit.templates.commands',
      'optional',
      COMMAND_TEMPLATES_KEYS
    )
    const commands = Object.fromEntries(
      Object.entries(commandsAt).filter(([name, template]) => {
        const key = `devkit.templates.commands.${name}`
        if (typeof template !== 'string') {
          problem(key, `${key} has to be a string. devkit takes the built-in one.`)
        }
        return typeof template === 'string'
      })
    )
    return {
      ...(devkitAt.templates !== undefined && {
        templates: {
          ...(templatesAt.files !== undefined && { files }),
          ...(templatesAt.commands !== undefined && { commands }),
        },
      }),
    }
  }
  const config: RepoConfig = {
    configFiles,
    semanticExtnamePrefixes,
    tools,
    ...(top.devkit !== undefined && { devkit: devkitOf() }),
  }
  return { config, problems }
}
