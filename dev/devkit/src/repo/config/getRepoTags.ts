import type { ConfigProblem } from './ConfigProblem'
import type { RepoConfig } from './RepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import repo from '../../../../../repo.config.ts'
import type { RepoTags } from './RepoTags'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { Tags } from '@bemoje/tags/Tags'
import { braceOfFolders as braceOf } from './braceOfFolders'
import { defineTags } from '@bemoje/tags/defineTags'
import { escapeOfPath as escapeOf } from './escapeOfPath'
import { expandTagGlob } from './expandTagGlob'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { readIgnoreFileGlobs } from './readIgnoreFileGlobs'
import { keysOf } from '@bemoje/iter/keysOf'
import { map } from '@bemoje/iter/map'

/**
 * The tags of a repo, from its repo config and what devkit knows of the repo. In a glob of a tag, `<workspace>` is
 * made the folders of the workspaces (as the root package.json lists them), and `<lib>`, `<app>` and `<dev>` (a
 * placeholder for each kind of workspace) those of that kind, as one glob in braces. A `<` and a `>` are in no file
 * name on Windows, so a placeholder is never a real path. A placeholder that is not known is a problem, and the glob
 * is left out.
 *
 * The tags devkit provides are added: the ignored files as the globs of the .gitignore of the root, those of the
 * workspaces, of each kind and of the private and published ones as the folders of the workspaces as globs
 * (escaped), and that of the root as every file that is in no workspace. Nothing here throws for what the config says.
 */
export function getRepoTags<Tag extends string>(
  config: Pick<RepoConfig<Tag>, 'tags'>
): RepoTags<Tag | RepoProvidedTag> {
  const problems: ConfigProblem[] = []
  const file = repo.paths.repoConfig
  const workspaces = getWorkspaces()
  const folders = (filter: (ws: (typeof workspaces)[number]) => boolean) => {
    return workspaces.filter(filter).map((ws) => {
      return ws.path
    })
  }
  const placeholders: Record<string, string[]> = {
    workspace: folders(() => {
      return true
    }),
    ...Object.fromEntries(
      keysOf(repo.kinds).map((kind) => {
        return [
          kind,
          folders((ws) => {
            return ws.kind === kind
          }),
        ]
      })
    ),
  }

  const expand = (glob: string, tag: string): string | undefined => {
    return expandTagGlob(glob, placeholders, (written) => {
      return problems.push({
        file,
        key: `tags.${tag}`,
        message: `${file}: tags.${tag}: ${written} is no placeholder, so the glob ${glob} is left out. Known: ${Object.keys(
          placeholders
        )
          .map((one) => {
            return `<${one}>`
          })
          .join(', ')}.`,
      })
    })
  }
  const expandAll = (globs: string | readonly string[], tag: string) => {
    return [globs]
      .flat()
      .map((glob) => {
        return typeof glob === 'string' ? expand(glob, tag) : glob
      })
      .filter((glob) => {
        return glob !== undefined
      })
  }
  const definitions = map(config.tags as Record<string, TagDefinition>, (definition, tag): TagDefinition => {
    if (typeof definition === 'string' || Array.isArray(definition)) {
      return expandAll(definition as string | string[], tag)
    }
    const files = (definition as { files?: unknown } | null)?.files
    return typeof files === 'string' || Array.isArray(files)
      ? { ...(definition as object), files: expandAll(files as string[], tag) }
      : definition
  })

  const ignored = readIgnoreFileGlobs(repo.paths.gitignore)
  problems.push(...ignored.problems)
  // What is in the folders, as one glob: none for no folder
  const under = (dirs: readonly string[]) => {
    return dirs.length ? [`${braceOf(dirs)}/**`] : []
  }
  const what = (name: RepoProvidedTag) => {
    return RepoProvidedTag[name]
  }
  const provided: Record<RepoProvidedTag, TagDefinition> = {
    ignored: { files: ignored.globs, what: what('ignored') },
    workspace: { files: under(placeholders.workspace), what: what('workspace') },
    root: { not: ['workspace'], what: what('root') },
    lib: { files: under(placeholders.lib), what: what('lib') },
    app: { files: under(placeholders.app), what: what('app') },
    dev: { files: under(placeholders.dev), what: what('dev') },
    private: {
      files: under(
        folders((ws) => {
          return ws.isPrivate
        })
      ),
      what: what('private'),
    },
    published: {
      files: under(
        folders((ws) => {
          return !ws.isPrivate
        })
      ),
      what: what('published'),
    },
  }
  const packageJsons = [
    repo.paths.packageJson,
    ...placeholders.workspace.map((dir) => {
      return `${escapeOf(dir)}/${repo.workspace.packageJson}`
    }),
  ]
  const readFrom: Partial<Record<RepoProvidedTag, string[]>> = {
    ignored: [repo.paths.gitignore],
    workspace: [repo.paths.packageJson],
    root: [repo.paths.packageJson],
    lib: [repo.paths.packageJson],
    app: [repo.paths.packageJson],
    dev: [repo.paths.packageJson],
    private: packageJsons,
    published: packageJsons,
  }

  const tags = defineTags({ ...definitions, ...provided } as Record<string, TagDefinition>) as Tags<
    Tag | RepoProvidedTag
  >
  return { tags, readFrom: readFrom as RepoTags<Tag | RepoProvidedTag>['readFrom'], placeholders, problems }
}
