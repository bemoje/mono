import { BuiltPackageFile } from './BuiltPackageFile'
import type { ConfigProblem } from './types/ConfigProblem'
import type { RepoConfig } from './types/RepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import { RepoRootFile } from './RepoRootFile'
import type { RepoTags } from './types/RepoTags'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { Tags } from '@bemoje/tags/Tags'
import { WorkspaceKind } from './WorkspaceKind'
import { braceOfFolders as braceOf } from './internal/expandTagGlob'
import { defineTags } from '@bemoje/tags/defineTags'
import { escapeOfPath as escapeOf } from './internal/expandTagGlob'
import { expandTagGlob } from './internal/expandTagGlob'
import { getWorkspaces } from './getWorkspaces'
import { readIgnoreFileGlobs } from './readIgnoreFileGlobs'

/**
 * The tags of a repo, from its repo.config.ts (`RepoConfig`) and what devkit knows of the repo, as `@bemoje/tags` asks
 * them. In a glob of a tag, `<workspace>` is made the folders of the workspaces (the `workspaces` of the root
 * package.json, `getWorkspaces`), and `<lib>` and `<app>` (a placeholder for each `WorkspaceKind`) those of that
 * kind, as one glob: `{libs/a,libs/b}/src/**`. A `<` and a `>` are in no file name on Windows, so a placeholder is
 * never a real path. A placeholder that is not known is a problem, and the glob is left out.
 *
 * The tags devkit provides (`RepoProvidedTag`) are added: `ignored` the globs of the .gitignore of the root
 * (`readIgnoreFileGlobs`), `workspace`, `lib`, `app`, `private` and `published` the folders of the workspaces as globs (escaped),
 * and `root` every file that is in no workspace. Nothing here throws for what the config says.
 *
 * @param root - The repo root.
 */
export function getRepoTags<Tag extends string>(
  root: string,
  config: Pick<RepoConfig<Tag>, 'tags'>
): RepoTags<Tag | RepoProvidedTag> {
  const problems: ConfigProblem[] = []
  const file = RepoRootFile.repoConfig
  const workspaces = getWorkspaces(root)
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
      (Object.keys(WorkspaceKind) as WorkspaceKind[]).map((kind) => {
        return [
          kind,
          folders((ws) => {
            return ws.kind === kind
          }),
        ]
      })
    ),
  }

  // A glob with each placeholder made one glob of its folders; undefined when one is not known or has no folder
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
  const definitions: Record<string, TagDefinition> = Object.fromEntries(
    Object.entries<TagDefinition>(config.tags).map(([tag, definition]) => {
      if (typeof definition === 'string' || Array.isArray(definition)) {
        return [tag, expandAll(definition as string | string[], tag)]
      }
      const files = (definition as { files?: unknown } | null)?.files
      return [
        tag,
        typeof files === 'string' || Array.isArray(files)
          ? { ...(definition as object), files: expandAll(files as string[], tag) }
          : definition,
      ]
    })
  )

  const ignored = readIgnoreFileGlobs(root, RepoRootFile.gitignore)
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
    RepoRootFile.packageJson,
    ...placeholders.workspace.map((dir) => {
      return `${escapeOf(dir)}/${BuiltPackageFile.packageJson}`
    }),
  ]
  const readFrom: Partial<Record<RepoProvidedTag, string[]>> = {
    ignored: [RepoRootFile.gitignore],
    workspace: [RepoRootFile.packageJson],
    root: [RepoRootFile.packageJson],
    lib: [RepoRootFile.packageJson],
    app: [RepoRootFile.packageJson],
    private: packageJsons,
    published: packageJsons,
  }

  const tags = defineTags({ ...definitions, ...provided } as Record<string, TagDefinition>) as Tags<
    Tag | RepoProvidedTag
  >
  return { tags, readFrom: readFrom as RepoTags<Tag | RepoProvidedTag>['readFrom'], placeholders, problems }
}
