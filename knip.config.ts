import type { IssueType } from 'knip'
import type { KnipConfig } from 'knip'
import { getRepoTags } from './dev/devkit/src/repo/config/getRepoTags.ts'
import { isTagged } from '@bemoje/tags/isTagged'
import repo from './repo.config.ts'

const { tags, placeholders } = getRepoTags(repo)

// Every kind knip has, so that a kind a new knip adds fails the typecheck until it is named here: with no `include` knip
// leaves out nsExports, nsTypes and cycles, and with one it reports only what it names. A public export of a lib may be
// unused: the `exports` of its package.json are entries.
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

  // A type that is used only in its own file is the type of an exported function's parameters or result: it is
  // exported so that a caller can name it. Functions and constants get no such pass.
  ignoreExportsUsedInFile: { interface: true, type: true },

  // The workspaces of the playground (the tag playground of repo.config.ts), tried out by hand
  ignoreWorkspaces: placeholders.workspace.filter((dir) => {
    return isTagged(tags, `${dir}/${repo.workspace.packageJson}`, 'playground')
  }),

  // Each lib's entry files are the `exports` of its package.json, which knip reads by itself. A workspace named
  // below does not also get the settings of the pattern that matches it ("dev/*"): what it needs of them is repeated.
  workspaces: {
    '.': {
      // The `typecheckRepo` of devkit starts vue-tsc when `tools.typescript.checker` of repo.config.ts is 'vue-tsc', and
      // `dk build` starts publint and attw (the bin of @arethetypeswrong/cli) from node_modules: nothing imports
      // them and no script names them.
      ignoreDependencies: ['vue-tsc', 'publint', '@arethetypeswrong/cli'],
    },

    [`${repo.kinds.app}/*`]: {
      entry: [`${repo.workspace.src}/${repo.workspace.entry.app}`],
    },

    // The examples of a lib are run by hand; its `exports` knip reads by itself.
    [`${repo.kinds.lib}/*`]: {
      entry: [`${repo.workspace.examples}/*.ts`],
    },

    // A dev workspace runs from its source: main.ts of devkit and work, `yarn dk` and `yarn work`, knip finds in the
    // root's scripts. The examples of devkit are run by hand, and a test reads its fixtures by their path.
    [`${repo.kinds.dev}/*`]: {
      entry: [`${repo.workspace.examples}/*.ts`, `${repo.workspace.src}/${repo.workspace.tests}/fixtures/*.ts`],
    },

    [`${repo.kinds.dev}/devkit`]: {
      // run-examples.ts is run by hand: this goes when the script is a command.
      entry: [
        `${repo.workspace.examples}/*.ts`,
        `${repo.workspace.src}/${repo.workspace.tests}/fixtures/*.ts`,
        'src/commands/run-examples.ts',
      ],
    },

    [`${repo.kinds.dev}/work`]: {
      // hook.ts is the entry of every hook of Claude Code (.claude/settings.json); the site's code is loaded by its
      // page, site/index.html. main.ts, `yarn work`, knip finds in the root's script.
      entry: ['src/hook.ts', 'site/src/main.ts'],
    },
  },

  rules,
} satisfies KnipConfig
