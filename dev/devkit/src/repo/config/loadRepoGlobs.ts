import repo from '../../../../../repo.config.ts'
import { REPO_GLOBS_BY_ROOT } from './REPO_GLOBS_BY_ROOT'
import type { RepoGlobs } from './RepoGlobs'
import type { RepoTag } from './RepoTag'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getRepoTags } from './getRepoTags'
import { globsOf as globsOfQuery } from '@bemoje/tags/globsOf'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '../files/listRepoFiles'
import { readTestReads } from './readTestReads'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'

/**
 * Makes the globs of the commands of the repo from what it says, once for its root, and keeps them for the rest of the
 * run. Git is not asked, unless a query has no globs.
 */
export async function loadRepoGlobs(): Promise<RepoGlobs> {
  const root = getRepoRootDirpath()
  const done = REPO_GLOBS_BY_ROOT.get(root)
  if (done) {
    return done
  }
  const tags = getRepoTags(repo)
  const problems = [...tags.problems]
  const { tools } = repo

  // The files of the repo, tagged: only for a query that has no globs, the
  // first time one is asked. Such a list is the files when the run starts: a
  // file that is written later is not in it, so it is a problem, which a tag
  // that says the files with globs takes away.
  let index: ReturnType<typeof indexTags> | undefined
  const globsOf = (...query: TagQuery<RepoTag>[]): string[] => {
    const globs = globsOfQuery(tags.tags, ...query)
    if (globs.ok) {
      return [...globs.include, ...not(globs.exclude)]
    }
    const key = `tags: ${formatTagQuery(query)}`
    if (
      !problems.some((one) => {
        return one.key === key
      })
    ) {
      problems.push({
        file: repo.paths.repoConfig,
        key,
        message: `${repo.paths.repoConfig}: devkit asks the files of ${formatTagQuery(query)} as globs, and there are none (${globs.reason}). It takes the files as they are when the run starts. Declare a tag that says them with globs.`,
      })
    }
    index ??= indexTags(tags.tags, listRepoFiles())
    return filesTagged(index, ...query)
  }
  // A test decides the result of no tool
  const notTests = not(
    globsOf('test').filter((glob) => {
      return !glob.startsWith('!')
    })
  )
  const gitIgnored = not(globsOf('ignored'))
  const testFiles = globsOf(...tools.vitest.tests)
  const testReads = await readTestReads(testFiles, notTests, gitIgnored)
  problems.push(...testReads.problems)
  const globs: RepoGlobs = {
    tags,
    globsOf,
    gitIgnored,
    eslint: { files: globsOf(...tools.eslint.files) },
    prettier: { files: globsOf(...tools.prettier.files) },
    tests: {
      files: testFiles,
      config: [
        ...globsOf({ or: tools.vitest.configuredBy }),
        repo.paths.gitignore,
        repo.paths.repoConfig,
        repo.paths.packageJson,
        repo.paths.lockfile,
      ],
    },
    testReads: testReads.testReads,
    problems,
  }
  REPO_GLOBS_BY_ROOT.set(root, globs)
  return globs
}

// Globs that exclude what the given globs name
function not(globs: readonly string[]): string[] {
  return globs.map((glob) => {
    return `!${glob}`
  })
}
