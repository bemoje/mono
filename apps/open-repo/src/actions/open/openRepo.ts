import { findRepos } from './findRepos'
import { matchRepos } from './matchRepos'
import { openInEditor } from './openInEditor'
import { promptRepo } from './promptRepo'

const NO_REPO_GLOBS =
  'There are no --repo-globs. Run "orepo config edit" and add the globs of your repos, such as: "defaults": { "open-repo open": { "repoGlobs": ["~/repos/*"] } }'
const NO_REPOS = 'No directory matches the --repo-globs. Run "orepo config edit" to change their default.'

/** Opens the repo that the search picks, or else the one chosen in the prompt. */
export async function openRepo(
  search: string | undefined,
  { repoGlobs = [], ideLaunchCommand }: { repoGlobs?: string[]; ideLaunchCommand: string },
  logger: Pick<Console, 'log'>
): Promise<void> {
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
