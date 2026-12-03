import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { fixEmptyFiles } from './fixEmptyFiles'
import { install } from './install'
import { installFrozen } from './installFrozen'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/** The files of the repo that git does not ignore, but not what is built or installed: as `fix-dash-chars` has them. */
const repoFilesOf = (root: string) => ['**/*', ...repoGlobsOf(root).gitIgnored, `!${RepoFolder.yarn}/**`]

/** Replaces each em dash with a hyphen in the files of the repo, each changed file on its own. */
export const fixDashChars = defineTask({
  name: 'fix-dash-chars',
  description: 'Replace each em dash with a hyphen in the files of the repo.',
  after: [install, installFrozen, fixEmptyFiles],
  inputFiles: ({ root }) => repoFilesOf(root),
  configFiles: withTaskCode(import.meta.url, []),
  outputFiles: ({ root }) => repoFilesOf(root),
  granularity: 'file',
  run: async ({ files, root, log }) => {
    const { replaceDashChars } = await import('../commands/fix_dash_chars')
    await replaceDashChars(files, taskLogger(log), root)
  },
})
