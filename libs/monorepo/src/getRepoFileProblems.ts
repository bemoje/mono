import repo from '../../../repo.config.ts'
import type { ConfigProblem } from './types/ConfigProblem'
import { Minimatch } from 'minimatch'
import type { RepoConfig } from './types/RepoConfig'
import { RepoProvidedTag } from './RepoProvidedTag'
import type { RepoTags } from './types/RepoTags'
import { braceExpand } from 'minimatch'
import { expandTagGlob } from './internal/expandTagGlob'
import fs from 'node:fs'
import { getRepoRootDirpath } from './getRepoRootDirpath'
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
 *   it out, as the file of one machine (`.claude/settings.local.json`);
 * - a glob of a place (with a wildcard or a placeholder, and no `**` folder in front, which is of a name anywhere)
 *   that takes no file git holds or does not ignore: the place was moved or is gone.
 *
 * The files git holds are tagged here (`listRepoFiles`, `indexTags`).
 *
 * @param repoTags - The tags of the repo (`getRepoTags`).
 */
export function getRepoFileProblems(
  config: Pick<RepoConfig, 'tags'>,
  repoTags: Pick<RepoTags, 'tags' | 'placeholders'>
): ConfigProblem[] {
  const { tags, placeholders } = repoTags
  const files = listRepoFiles()
  const index = indexTags(tags, listRepoFiles({ isHeld: true }))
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
      message: `${file}: git holds it, and no tag of ${repo.paths.repoConfig} takes it: add it to a tag that says what it is.`,
    })
  }
  for (const [tag, definition] of Object.entries(config.tags)) {
    const isLong = typeof definition === 'object' && !Array.isArray(definition)
    const written = isLong ? (definition as { files?: unknown }).files : definition
    const globs = [written ?? []].flat().filter((glob): glob is string => {
      return typeof glob === 'string'
    })
    const named = globs
      .filter((glob) => {
        return !glob.startsWith('!') && !glob.includes('<')
      })
      .flatMap((glob) => {
        return braceExpand(glob)
      })
      .filter((path) => {
        return !hasMagic(path)
      })
    for (const path of named) {
      if (!fs.existsSync(upath.join(getRepoRootDirpath(), path)) && !isTagged(tags, path, 'ignored')) {
        problems.push({
          file: repo.paths.repoConfig,
          key: `tags.${tag}`,
          message: `${repo.paths.repoConfig}: tags.${tag} names ${path}, which is not there, and .gitignore does not leave it out.`,
        })
      }
    }
    for (const glob of globs) {
      const place = glob.replace(/^!/, '')
      const expanded = expandTagGlob(place, placeholders)
      const isOfPlace = !place.startsWith('**/') && (place.includes('<') || hasMagic(place))
      if (isOfPlace && expanded !== undefined) {
        const matcher = new Minimatch(expanded, { dot: true })
        if (
          !files.some((file) => {
            return matcher.match(file)
          })
        ) {
          problems.push({
            file: repo.paths.repoConfig,
            key: `tags.${tag}`,
            message: `${repo.paths.repoConfig}: tags.${tag}: ${glob} is a glob of a place, and takes no file there that git holds or does not ignore.`,
          })
        }
      }
    }
  }
  return problems
}
