import type { KnipConfig } from 'knip'

export default {
  include: ['nsTypes', 'nsExports'],

  // A type that is used only in its own file is the type of an exported function's parameters or result: it is
  // exported so that a caller can name it. Functions and constants get no such pass.
  ignoreExportsUsedInFile: { interface: true, type: true },

  ignoreWorkspaces: ['apps/playground'],
  // Commands of Windows itself, run by libs/os and libs/terminal: no package provides them.
  ignoreBinaries: ['reg', 'cls'],

  // Each lib's entry files are the `exports` of its package.json, which knip reads by itself. A workspace named
  // below does not also get the settings of the pattern that matches it ("apps/*"): what it needs of them is repeated.
  workspaces: {
    'apps/*': {
      entry: ['src/*.ts'],
    },

    'apps/devkit': {
      entry: ['src/*.ts'],
      // Imported by @bemoje/monorepo, which the app bundles. Its build settings keep them out of the bundle ("devkit":
      // { "build": { "external": [...] } } in its package.json), so the published package has to list them.
      // dependency-cruiser cannot be bundled, and it loads typescript from where it is installed itself: without
      // typescript beside it, it reads no TypeScript file.
      ignoreDependencies: ['dependency-cruiser'],
    },

    // The examples of a lib are run by hand.
    'libs/*': {
      entry: ['examples/*.ts'],
    },

    // The files that are run or loaded from outside this folder: SMS.ts by hand, enablePrettyStackTrace.ts by the `dk`
    // and `ts` scripts of the root package.json.
    'scripts': {
      entry: ['*.ts'],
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
    binaries: 'error',
    unresolved: 'error',
    exports: 'error',
    types: 'error',
    duplicates: 'error',
    enumMembers: 'error',
    catalog: 'error',
  },
} satisfies KnipConfig
