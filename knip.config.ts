import type { IssueType } from 'knip'
import type { KnipConfig } from 'knip'
import { getRepoTags } from './dev/devkit/src/repo/config/getRepoTags.ts'
import { isTagged } from '@bemoje/tags/isTagged'
import repo from './repo.config.ts'

const { tags, placeholders } = getRepoTags(repo)

// Every kind knip has, so that a kind a new knip adds fails the typecheck until
// it is named here: left to itself knip leaves out some kinds, such as cycles,
// and given a list it reports only what the list names. A public export of a
// lib may be unused: what its package.json exports are entries.
const rules: Record<IssueType, 'error' | 'warn'> = {
  nsTypes: 'error',
  nsExports: 'error',
  files: 'error',
  dependencies: 'error',
  devDependencies: 'error',
  optionalPeerDependencies: 'error',
  unlisted: 'error',
  binaries: 'warn',
  unresolved: 'error',
  exports: 'error',
  types: 'error',
  duplicates: 'error',
  subpaths: 'error',
  enumMembers: 'error',
  namespaceMembers: 'error',
  catalog: 'error',
  catalogReferences: 'error',
  cycles: 'error',
}

export default {
  include: Object.keys(rules) as IssueType[],

  // A type that is used only in its own file is the type of an exported
  // function's parameters or result: it is exported so that a caller can name
  // it. Functions and constants get no such pass.
  ignoreExportsUsedInFile: { interface: true, type: true },

  // The workspaces of the playground, tried out by hand
  ignoreWorkspaces: placeholders.workspace.filter((dir) => {
    return isTagged(tags, `${dir}/${repo.workspace.packageJson}`, 'playground')
  }),

  // Each lib's entry files are what its package.json exports, which knip reads
  // by itself. A workspace named below does not also get the settings of the
  // pattern that matches it: what it needs of them is repeated.
  workspaces: {
    '.': {
      // The typecheck of devkit starts vue-tsc when the repo's config says so,
      // and `dk build` starts publint and attw (the bin of
      // @arethetypeswrong/cli) from node_modules: nothing imports them and no
      // script names them.
      ignoreDependencies: ['vue-tsc', 'publint', '@arethetypeswrong/cli'],
    },

    [`${repo.kinds.app}/*`]: {
      entry: [`${repo.workspace.src}/${repo.workspace.entry.app}`],
    },

    // The gates run the examples of a lib, which nothing imports
    [`${repo.kinds.lib}/*`]: {
      entry: [`${repo.workspace.examples}/*.${repo.extnamePrefixes.example}.ts`],
    },

    [`${repo.kinds.dev}/work`]: {
      // The entry of the hooks of Claude Code is named by its settings alone,
      // and the site's code is loaded by its page. The entry of `yarn work`
      // knip finds in the root's script.
      entry: ['src/hook.ts', 'site/src/main.ts'],
    },
  },

  rules,
} satisfies KnipConfig
