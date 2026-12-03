import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { DevkitCommandTemplates } from './defineRepoConfig'
import type { DevkitConfig } from './defineRepoConfig'
import type { DevkitFileTemplates } from './defineRepoConfig'
import type { RepoConfig } from './defineRepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import { RepoRootFile } from './RepoRootFile'
import type { RepoToolFiles } from './defineRepoConfig'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { defineTags } from '@bemoje/tags/defineTags'
import { tagProblems } from '@bemoje/tags/tagProblems'

// The keys that the check knows are those of the types: one that the type has and the list not, or the other way
// round, does not compile
const keysOf = <T>(keys: Record<keyof T, true>) => Object.keys(keys)
const CONFIG_KEYS = keysOf<RepoConfig>({ tags: true, tools: true, devkit: true })
const TOOLS_KEYS = keysOf<RepoConfig['tools']>({
  eslint: true,
  prettier: true,
  knip: true,
  typescript: true,
  vitest: true,
})
const TOOL_FILES_KEYS = keysOf<RepoToolFiles>({ files: true, configuredBy: true })
const TYPESCRIPT_KEYS = keysOf<RepoConfig['tools']['typescript']>({ projects: true, configuredBy: true })
const VITEST_KEYS = keysOf<RepoConfig['tools']['vitest']>({ configuredBy: true, tests: true, coverage: true })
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
const PROVIDED = Object.keys(RepoProvidedTag)
// Keys of an older repo.config.ts, each with what took its place
const REPLACED: Record<string, string> = {
  configFiles:
    'configFiles is replaced by tags: a tag for the config files of each tool (yarn, git, typescript, ...), and a tag config that is any of them.',
  semanticExtnamePrefixes:
    'semanticExtnamePrefixes is replaced by tags: a tag for each kind of file (test, example, temp, ...), with what it means in its what.',
  ignoredBy:
    "ignoredBy is replaced by '!ignored' in files: the tag ignored, which devkit provides, is what .gitignore leaves out.",
}

/** A key of an object that is not there: the empty value of its kind, where a key that has to be there is a problem. */
type Presence = 'required' | 'optional'

/**
 * Checks the default export of a repo.config.ts (`RepoConfig`), as it is loaded, and gives what devkit can take of it.
 * It never throws. A key that this version of devkit does not know is left out, and a value of the wrong form, or a
 * key that has to be there and is not, is taken as empty (no tags, no files, no settings): each is a problem that names
 * the file and the key (`ConfigProblem`), and the command goes on with the rest. A key of an older repo.config.ts
 * (`configFiles`, `semanticExtnamePrefixes`, a tool's `ignoredBy`) is one problem that says what took its place.
 *
 * Of the tags: a tag with the name of one that devkit provides (`RepoProvidedTag`) is left out; what is wrong with a
 * definition (its form, a name of no tag, a cycle, a tag that says nothing, `tagProblems`) is a problem, and the tag
 * has no path, or goes on without what is wrong. A name in a query or a `configuredBy` of a tool that is no tag is left
 * out: `defineRepoConfig` makes it an error of the type already.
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
            Object.hasOwn(REPLACED, name)
              ? `${key}.${REPLACED[name]} devkit leaves it out.`
              : `${key}.${name} is unknown to this version of devkit, which leaves it out. It knows: ${known.join(', ')}.`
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

  const top = objectAt(value, 'default export', 'required', CONFIG_KEYS)

  const tagsAt = objectAt(top.tags, 'tags', 'required')
  const tags = Object.fromEntries(
    Object.entries(tagsAt).filter(([name]) => {
      if (PROVIDED.includes(name)) {
        problem(
          `tags.${name}`,
          `tags.${name}: devkit provides a tag of that name (${RepoProvidedTag[name as RepoProvidedTag]}), so this one is left out.`
        )
      }
      return !PROVIDED.includes(name)
    })
  ) as Record<string, TagDefinition>
  const names = new Set([...Object.keys(tags), ...PROVIDED])
  // The definitions as @bemoje/tags reads them, those devkit provides by any glob: only their names count here
  const provided = Object.fromEntries(PROVIDED.map((name) => [name, '**']))
  for (const { tag, message } of tagProblems(defineTags({ ...tags, ...provided }))) {
    problem(`tags.${tag}`, `tags.${tag}: ${message}`)
  }

  // A query of tags, without what names no tag or is of no form a query has, each a problem
  const queryAt = (at: unknown, key: string): TagQuery[] => {
    if (!Array.isArray(at)) {
      problem(
        key,
        `${key} has to be a list of tags to query (a name, '!name', { or: [...] }, { and: [...] }). devkit takes it as empty.`
      )
      return []
    }
    return at.flatMap((arg): TagQuery[] => {
      if (typeof arg === 'string') {
        const name = arg.startsWith('!') ? arg.slice(1) : arg
        if (!names.has(name)) {
          problem(key, `${key} names ${JSON.stringify(name)}, which is no tag, so it is left out.`)
          return []
        }
        return [arg]
      }
      const group = arg && typeof arg === 'object' && !Array.isArray(arg) ? Object.keys(arg) : []
      if (group.length === 1 && (group[0] === 'or' || group[0] === 'and')) {
        const of = group[0] as 'or' | 'and'
        return [{ [of]: queryAt((arg as Record<string, unknown>)[of], `${key}.${of}`) } as unknown as TagQuery]
      }
      problem(
        key,
        `${key} holds ${JSON.stringify(arg)}, which is no name, '!name', { or: [...] } or { and: [...] }, so it is left out.`
      )
      return []
    })
  }
  // The names of a list that are tags, each other one a problem
  const configuredByAt = (at: unknown, key: string): string[] =>
    stringsAt(at, key).filter((name) => {
      if (!names.has(name)) {
        problem(key, `${key} names ${JSON.stringify(name)}, which is no tag, so it is left out.`)
      }
      return names.has(name)
    })

  const toolsAt = objectAt(top.tools, 'tools', 'required', TOOLS_KEYS)
  const toolFilesOf = (name: 'eslint' | 'prettier' | 'knip'): RepoToolFiles => {
    const key = `tools.${name}`
    const at = objectAt(toolsAt[name], key, 'required', TOOL_FILES_KEYS)
    return {
      files: queryAt(at.files, `${key}.files`),
      configuredBy: configuredByAt(at.configuredBy, `${key}.configuredBy`),
    }
  }
  const typescriptAt = objectAt(toolsAt.typescript, 'tools.typescript', 'required', TYPESCRIPT_KEYS)
  const vitestAt = objectAt(toolsAt.vitest, 'tools.vitest', 'required', VITEST_KEYS)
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
      tests: queryAt(vitestAt.tests, 'tools.vitest.tests'),
      coverage: queryAt(vitestAt.coverage, 'tools.vitest.coverage'),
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
    tags,
    tools,
    ...(top.devkit !== undefined && { devkit: devkitOf() }),
  }
  return { config, problems }
}
