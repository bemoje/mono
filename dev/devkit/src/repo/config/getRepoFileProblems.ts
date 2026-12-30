import repo from '../../../../../repo.config.ts'
import type { ConfigProblem } from './ConfigProblem'
import type { RepoConfig } from './RepoConfig'
import type { RepoTags } from './RepoTags'
import { expandTagGlob } from './expandTagGlob'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '../files/listRepoFiles'
import { minimatch } from 'minimatch'

// The tag of the files that git is never to hold
const TEMP = 'temp'

/**
 * What is wrong with the files of a repo by its tags, each a problem that the platform check fails on:
 *
 * - a file that git holds and that is tagged as temporary: a temp file can be deleted at any time, and is never in git;
 * - a glob of a place (with no `**` directory in front, which is of a name anywhere) that takes no file git holds or does
 *   not ignore: the place was moved or is gone.
 */
export function getRepoFileProblems(
  config: Pick<RepoConfig, 'tags'>,
  { tags, placeholders }: Pick<RepoTags, 'tags' | 'placeholders'>
): ConfigProblem[] {
  return [...findHeldTempFiles(tags), ...findPlacesWithoutFile(config, placeholders)]
}

function findHeldTempFiles(tags: RepoTags['tags']): ConfigProblem[] {
  const held = indexTags(tags, listRepoFiles({ isHeld: true }))
  return filesTagged(held, TEMP).map((file) => {
    return {
      file,
      key: TEMP,
      message: `${file}: git holds it, and it is tagged ${TEMP}, which git is never to hold: git rm --cached it, or rename it.`,
    }
  })
}

function findPlacesWithoutFile(
  config: Pick<RepoConfig, 'tags'>,
  placeholders: RepoTags['placeholders']
): ConfigProblem[] {
  const files = listRepoFiles()
  const hasNoFile = (glob: string) => {
    const place = expandTagGlob(glob.replace(/^!/, ''), placeholders)
    return place !== undefined && !minimatch.match(files, place, { dot: true }).length
  }
  return Object.entries(config.tags).flatMap(([tag, globs]) => {
    return [globs]
      .flat()
      .filter((glob) => {
        return !/^!?\*\*\//.test(glob) && hasNoFile(glob)
      })
      .map((glob) => {
        return {
          file: repo.root.repoConfig,
          key: `tags.${tag}`,
          message: `${repo.root.repoConfig}: tags.${tag}: ${glob} is a glob of a place, and takes no file there that git holds or does not ignore.`,
        }
      })
  })
}
