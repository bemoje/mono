import { BuiltPackageFile } from '../build/BuiltPackageFile'
import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { RepoConfig } from './defineRepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import { RepoRootFile } from './RepoRootFile'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import type { Tags } from '@bemoje/tags/Tags'
import { WorkspaceKind } from '../workspace/WorkspaceKind'
import { defineTags } from '@bemoje/tags/defineTags'
import { escape } from 'minimatch'
import { getWorkspaceKind } from '../workspace/getWorkspaceKind'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { readIgnoreFileGlobs } from './readIgnoreFileGlobs'

/** The tags of a repo, ready to be asked (`getRepoTags`). */
export interface RepoTags<Name extends string = string> {
  /** The tags of repo.config.ts, with each placeholder made the folders it stands for, and those devkit provides. */
  tags: Tags<Name>
  /**
   * For each tag that devkit provides, the files it is read from, as globs from the root: a change in one of them
   * changes what the tag has (`.gitignore` for `ignored`), so it decides the result of a tool whose query reaches it.
   */
  readFrom: Readonly<Partial<Record<Name, readonly string[]>>>
  /** The placeholders of a glob, each with the folders it stands for, as paths from the root. */
  placeholders: Readonly<Record<string, readonly string[]>>
  /** What could not be taken: a placeholder that is not known, a pattern of .gitignore that cannot be said. */
  problems: ConfigProblem[]
}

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
  const folders = (filter: (ws: (typeof workspaces)[number]) => boolean) =>
    workspaces.filter(filter).map((ws) => ws.relativePath)
  const placeholders: Record<string, string[]> = {
    workspace: folders(() => true),
    ...Object.fromEntries(
      (Object.keys(WorkspaceKind) as WorkspaceKind[]).map((kind) => [
        kind,
        folders((ws) => getWorkspaceKind(ws) === kind),
      ])
    ),
  }

  // A glob with each placeholder made one glob of its folders; undefined when one is not known or has no folder
  const expand = (glob: string, tag: string): string | undefined => {
    let isEmpty = false
    const expanded = glob.replaceAll(/<([^<>]*)>/g, (written, name: string) => {
      const dirs = placeholders[name]
      if (!Object.hasOwn(placeholders, name)) {
        problems.push({
          file,
          key: `tags.${tag}`,
          message: `${file}: tags.${tag}: ${written} is no placeholder, so the glob ${glob} is left out. Known: ${Object.keys(
            placeholders
          )
            .map((one) => `<${one}>`)
            .join(', ')}.`,
        })
        isEmpty = true
        return written
      }
      isEmpty ||= dirs.length === 0
      return braceOf(dirs)
    })
    return isEmpty ? undefined : expanded
  }
  const expandAll = (globs: string | readonly string[], tag: string) =>
    [globs]
      .flat()
      .map((glob) => (typeof glob === 'string' ? expand(glob, tag) : glob))
      .filter((glob) => glob !== undefined)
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
  const under = (dirs: readonly string[]) => (dirs.length ? [`${braceOf(dirs)}/**`] : [])
  const isPrivate = (ws: (typeof workspaces)[number]) => ws.packageJson.private === true
  const what = (name: RepoProvidedTag) => RepoProvidedTag[name]
  const provided: Record<RepoProvidedTag, TagDefinition> = {
    ignored: { files: ignored.globs, what: what('ignored') },
    workspace: { files: under(placeholders.workspace), what: what('workspace') },
    root: { not: ['workspace'], what: what('root') },
    lib: { files: under(placeholders.lib), what: what('lib') },
    app: { files: under(placeholders.app), what: what('app') },
    private: { files: under(folders(isPrivate)), what: what('private') },
    published: { files: under(folders((ws) => !isPrivate(ws))), what: what('published') },
  }
  const packageJsons = [
    RepoRootFile.packageJson,
    ...placeholders.workspace.map((dir) => `${escapeOf(dir)}/${BuiltPackageFile.packageJson}`),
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

/**
 * Folders as one part of a glob, each escaped (minimatch's `escape`, braces too) so that a character a glob reads as a
 * pattern (`[`, `(`, `{`) stands for itself: a brace of more than one, and one as it is, which minimatch does not take
 * as a brace. A `,` in a folder's name is not escaped by minimatch and would split it in a brace, so it is escaped
 * there, where a brace reads `\,` as the character.
 */
function braceOf(dirs: readonly string[]): string {
  const escaped = dirs.map(escapeOf)
  return escaped.length === 1 ? escaped[0] : `{${escaped.map((dir) => dir.replaceAll(',', '\\,')).join(',')}}`
}

/** A path as a glob that matches it alone. */
function escapeOf(path: string): string {
  return escape(path, { magicalBraces: true })
}
