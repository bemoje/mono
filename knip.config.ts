import type { KnipConfig } from 'knip'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import repo from './repo.config.ts'

const { tags, placeholders } = getRepoTags(import.meta.dirname, repo)

export default {
  include: ['nsTypes', 'nsExports'],

  // A type that is used only in its own file is the type of an exported function's parameters or result: it is
  // exported so that a caller can name it. Functions and constants get no such pass.
  ignoreExportsUsedInFile: { interface: true, type: true },

  // The workspaces of the playground (the tag playground of repo.config.ts), tried out by hand
  ignoreWorkspaces: placeholders.workspace.filter((dir) => {
    return isTagged(tags, `${dir}/${repo.workspace.packageJson}`, 'playground')
  }),

  // Each lib's entry files are the `exports` of its package.json, which knip reads by itself. A workspace named
  // below does not also get the settings of the pattern that matches it ("apps/*"): what it needs of them is repeated.
  workspaces: {
    '.': {
      // The `typecheck` of `@bemoje/monorepo` starts vue-tsc when `tools.typescript.checker` of repo.config.ts is 'vue-tsc', and
      // `dk build-lib` starts publint and attw (the bin of @arethetypeswrong/cli) from node_modules: nothing imports
      // them and no script names them.
      ignoreDependencies: ['vue-tsc', 'publint', '@arethetypeswrong/cli'],
      // The script gateLog starts PowerShell, a program of the machine, not a package.
      ignoreBinaries: ['pwsh'],
    },

    [`${repo.kinds.app}/*`]: {
      entry: [`${repo.workspace.src}/*.ts`],
    },

    'apps/work': {
      // hook.ts is the entry of every hook of Claude Code (.claude/settings.json); the site's code is loaded by its
      // page, site/index.html. main.ts, `yarn work`, knip finds in the root's script.
      entry: ['src/hook.ts', 'site/src/main.ts'],
    },

    // The examples of a lib are run by hand.
    [`${repo.kinds.lib}/*`]: {
      entry: [`${repo.workspace.examples}/*.ts`],
    },
  },

  rules: {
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
    enumMembers: 'error',
    catalog: 'error',
  },
} satisfies KnipConfig
