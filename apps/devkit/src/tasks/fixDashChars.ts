import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { fixEmptyFiles } from './fixEmptyFiles'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/** The files of the repo that git does not ignore, but not what is built or installed: as `fix-dash-chars` has them. */
const repoFilesOf = (root: string) => ['**/*', ...repoGlobsOf(root).gitIgnored, `!${RepoFolder.yarn}/**`]

/**
 * Fails on an em dash in the files of the repo, each changed file on its own. With fix, it replaces each with a
 * hyphen.
 */
export const fixDashChars = defineTask({
  name: 'fix-dash-chars',
  description: 'Fail on an em dash in the files of the repo; with --fix, replace each with a hyphen.',
  inputFiles: ({ root }) => repoFilesOf(root),
  configFiles: withTaskCode(import.meta.url, []),
  fixable: { outputFiles: ({ root }) => repoFilesOf(root), after: [install, fixEmptyFiles] },
  granularity: 'file',
  run: async ({ files, root, log, isFix }) => {
    const { replaceDashChars } = await import('../commands/fix_dash_chars')
    await replaceDashChars(files, taskLogger(log), root, { isFix })
  },
})
