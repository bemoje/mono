import type { ConfigProblem } from './ConfigProblem'
import type { RepoProvidedTag } from './RepoProvidedTag'
import repo from '../../../../../repo.config.ts'
import type { RepoTag } from './RepoTag'
import type { RepoTags } from './RepoTags'
import { braceOfDirectories as braceOf } from './braceOfDirectories'
import { defineTags } from '@bemoje/tags/defineTags'
import { expandTagGlob } from './expandTagGlob'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { readIgnoreFileGlobs } from './readIgnoreFileGlobs'
import { keysOf } from '@bemoje/iter/keysOf'
import { map } from '@bemoje/iter/map'

/**
 * The tags of the repo, from its repo config and what devkit knows of the repo. In a glob of a tag, `<workspace>` is
 * made the directories of the workspaces (as the root package.json lists them), and `<lib>`, `<app>` and `<dev>` (a
 * placeholder for each kind of workspace) those of that kind, as one glob in braces. A `<` and a `>` are in no file
 * name on Windows, so a placeholder is never a real path. A placeholder that is not known is a problem, and the glob
 * is left out.
 *
 * The tags devkit provides are added: the ignored files as the globs of the .gitignore of the root, and those of the
 * workspaces and of each kind as their directories. Nothing here throws for what the config says.
 */
export function getRepoTags(): RepoTags<RepoTag> {
  const problems: ConfigProblem[] = []
  const file = repo.root.repoConfig
  const workspaces = getWorkspaces()
  const directories = (filter: (ws: (typeof workspaces)[number]) => boolean) => {
    return workspaces.filter(filter).map((ws) => {
      return ws.path
    })
  }
  const placeholders: Record<string, string[]> = {
    workspace: directories(() => {
      return true
    }),
    ...Object.fromEntries(
      keysOf(repo.kinds).map((kind) => {
        return [
          kind,
          directories((ws) => {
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
  const declared = map(repo.tags, (globs, tag): string[] => {
    return [globs].flat().flatMap((glob) => {
      return expand(glob, tag) ?? []
    })
  })

  const ignored = readIgnoreFileGlobs(repo.root.gitignore)
  problems.push(...ignored.problems)
  // What is in the directories, as one glob: none for no directory
  const under = (dirs: readonly string[]) => {
    return dirs.length ? [`${braceOf(dirs)}/**`] : []
  }
  const provided: Record<RepoProvidedTag, string[]> = {
    ignored: ignored.globs,
    workspace: under(placeholders.workspace),
    lib: under(placeholders.lib),
    app: under(placeholders.app),
    dev: under(placeholders.dev),
  }

  return { tags: defineTags({ ...declared, ...provided }), placeholders, problems }
}
