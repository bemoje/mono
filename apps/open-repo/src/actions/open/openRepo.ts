import { configFile } from '../../config'
import { findRepos } from './findRepos'
import { matchRepos } from './matchRepos'
import { openInEditor } from './openInEditor'
import { promptRepo } from './promptRepo'

const NO_REPO_GLOBS =
  'The config has no repoGlobs. Run "orepo config edit" and add the globs of your repos, such as: "repoGlobs": ["~/repos/*"]'
const NO_REPOS = 'No directory matches the repoGlobs of the config. Run "orepo config edit" to change them.'

/** Opens the repo that the search picks, or else the one chosen in the prompt. */
export async function openRepo(search: string | undefined, logger: Pick<Console, 'log'>): Promise<void> {
  const { repoGlobs, ideLaunchCommand } = configFile.load()
  const dirpaths = findRepos(repoGlobs)
  if (!dirpaths.length) {
    logger.log(repoGlobs.length ? NO_REPOS : NO_REPO_GLOBS)
    return
  }
  const dirpath = await chooseRepo(dirpaths, search, logger)
  if (dirpath) {
    await openInEditor(dirpath, ideLaunchCommand)
  }
}

async function chooseRepo(
  dirpaths: readonly string[],
  search: string | undefined,
  logger: Pick<Console, 'log'>
): Promise<string | undefined> {
  if (!search) {
    return promptRepo(dirpaths)
  }
  const matches = matchRepos(dirpaths, search)
  if (matches.length === 1) {
    return matches[0]
  }
  if (!matches.length) {
    logger.log(`No repo has "${search}" in its name.`)
    return promptRepo(dirpaths)
  }
  return promptRepo(dirpaths, search)
}
