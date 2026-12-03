import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { RepoConfig } from './defineRepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import { RepoRootFile } from './RepoRootFile'
import type { Tags } from '@bemoje/tags/Tags'
import { braceExpand } from 'minimatch'
import fs from 'node:fs'
import { hasMagic } from 'glob'
import { indexTags } from '@bemoje/tags/indexTags'
import { isTagged } from '@bemoje/tags/isTagged'
import { listRepoFiles } from './listRepoFiles'
import { untaggedFiles } from '@bemoje/tags/untaggedFiles'
import upath from 'upath'

/** The tag of the files that git is never to hold. */
const TEMP = 'temp'

/**
 * What is wrong with the files of a repo by its tags, each a problem (`ConfigProblem`) that `platform-check` fails on:
 *
 * - a file that git holds and that has the tag `temp`: a temp file can be deleted at any time, and is never in git;
 * - a file that git holds and that no tag of repo.config.ts takes (those devkit provides explain nothing): every file
 *   of the repo is to be explained by a tag;
 * - a file that a tag names by its path (no wildcard, no placeholder) and that is not there, unless .gitignore leaves
 *   it out, as the file of one machine (`.claude/settings.local.json`).
 *
 * The files git holds are tagged here (`listRepoFiles`, `indexTags`).
 *
 * @param root - The repo root.
 * @param tags - The tags of the repo (`getRepoTags`).
 */
export function getRepoFileProblems(
  root: string,
  config: Pick<RepoConfig, 'tags'>,
  tags: Tags<string>
): ConfigProblem[] {
  const index = indexTags(tags, listRepoFiles(root, { isHeld: true }))
  const problems: ConfigProblem[] = []
  for (const file of index.byTag.get(TEMP) ?? []) {
    problems.push({
      file,
      key: TEMP,
      message: `${file}: git holds it, and it is tagged ${TEMP}, which git is never to hold: git rm --cached it, or rename it.`,
    })
  }
  for (const file of untaggedFiles(index, Object.keys(RepoProvidedTag))) {
    problems.push({
      file,
      key: 'tags',
      message: `${file}: git holds it, and no tag of ${RepoRootFile.repoConfig} takes it: add it to a tag that says what it is.`,
    })
  }
  for (const [tag, definition] of Object.entries(config.tags)) {
    const isLong = typeof definition === 'object' && !Array.isArray(definition)
    const files = isLong ? (definition as { files?: unknown }).files : definition
    const named = [files ?? []]
      .flat()
      .filter((glob): glob is string => typeof glob === 'string' && !glob.startsWith('!') && !glob.includes('<'))
      .flatMap((glob) => braceExpand(glob))
      .filter((path) => !hasMagic(path))
    for (const path of named) {
      if (!fs.existsSync(upath.join(root, path)) && !isTagged(tags, path, 'ignored')) {
        problems.push({
          file: RepoRootFile.repoConfig,
          key: `tags.${tag}`,
          message: `${RepoRootFile.repoConfig}: tags.${tag} names ${path}, which is not there, and .gitignore does not leave it out.`,
        })
      }
    }
  }
  return problems
}
