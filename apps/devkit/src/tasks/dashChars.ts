import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { install } from './install'
import { prettier } from './prettier'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * The files of the repo that git does not ignore, dot folders such as .changeset and .claude included, but not what is
 * built or installed.
 */
const repoFilesOf = (root: string) => {
  return ['**/*', ...repoGlobsOf(root).gitIgnored, `!${RepoFolder.yarn}/**`]
}

/**
 * Fails on an em dash in the files of the repo, each changed file on its own. With fix, it replaces each with a
 * hyphen.
 */
export const dashChars = defineTask({
  name: 'dash-chars',
  alias: 'dc',
  summary: 'Fail on an em dash in the files of the repo.',
  description: 'With --fix, replace each with a hyphen.',
  inputFiles: ({ root }) => {
    return repoFilesOf(root)
  },
  configFiles: withTaskCode(import.meta.url, []),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    outputFiles: ({ root }) => {
      return repoFilesOf(root)
    },
    after: [install, prettier, emptyFiles],
  },
  granularity: 'file',
  run: async ({ files, root, log, isFix }) => {
    const { replaceDashChars } = await import('../commands/fix_dash_chars')
    await replaceDashChars(files, taskLogger(log), root, { isFix })
  },
})
