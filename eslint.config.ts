import type { ESLint } from 'eslint'
import type { Linter } from 'eslint'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { bemojePlugin } from '@bemoje/eslint/bemojePlugin'
import { defineConfig } from 'eslint/config'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginJsdoc from 'eslint-plugin-jsdoc'
import eslintPluginUnicorn from 'eslint-plugin-unicorn'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { globalIgnores } from 'eslint/config'
import globals from 'globals'
import { globsOf } from '@bemoje/tags/globsOf'
import { hashOfWorkspaceSource } from '@bemoje/monorepo/hashOfWorkspaceSource'
import pluginJs from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import repo from './repo.config.ts'
import tseslint from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

// The globs are those of the tags of repo.config.ts, from the repo root. In ESLint a glob names a folder at any depth
// only with `**/` in front: `*.ts` is the TypeScript files of the root folder alone.

const tags = getRepoTags(repo).tags

/**
 * The globs of a query of the tags that a block of ESLint takes as its `files` or `ignores`: those it takes, when it
 * leaves out none. A query that has no such globs is an error of this file: declare a tag that says the files.
 */
function filesOf(...query: TagQuery<(typeof tags.names)[number]>[]): string[] {
  const globs = globsOf(tags, ...query)
  if (!globs.ok || globs.exclude.length) {
    const reason = globs.ok ? `it leaves out ${globs.exclude.join(' ')}` : globs.reason
    throw new Error(`eslint.config.ts: the files of ${formatTagQuery(query)} are no list of globs: ${reason}`)
  }
  return [...globs.include]
}

/** Every TypeScript file (the tag `ts`). */
const TS_FILES = filesOf('ts')

/** Every JavaScript file (the tag `js`). */
const JS_FILES = filesOf('js')

/** Every Vue single-file component (the tag `vue`). */
const VUE_FILES = filesOf('vue')

/** The source of the apps and the libs (the tag `sourceTs`): what the strict rules are for. */
const SOURCE_FILES = filesOf('sourceTs')

/** The playground (the tag `playground`): tried out by hand, and not part of the import graph that selects the tests. */
const PLAYGROUND_FILES = filesOf('playground')

/**
 * The files that the rules for source files are not for: the tests, the playground, and the config files (this file,
 * vitest.config.ts, a tsup.config.ts).
 */
const RELAXED_FILES = filesOf({ or: ['test', 'playground', 'config'] })

/**
 * The relaxed files that are code, as ESLint's `files` takes them: an array in it is globs that all have to match. A
 * glob of `files` makes ESLint lint what it matches when it is given a folder, so a block's `files` names code only (the
 * tags of RELAXED_FILES take a package.json and a tsconfig.json too).
 */
const RELAXED_CODE_FILES = RELAXED_FILES.flatMap((glob) => {
  return [...TS_FILES, ...JS_FILES].map((code) => {
    return [glob, code]
  })
})

/** The src folder of every lib. */
const LIB_SRC = `${repo.kinds.lib}/*/${repo.workspace.src}`

/** The files that are a lib's exports: those of its src/ and src/types/, one export a file, named as the file. */
const LIB_EXPORT_FILES = [`${LIB_SRC}/*.ts`, `${LIB_SRC}/${repo.workspace.types}/*.ts`]

/** Every file of a lib's src/, at any depth. */
const LIB_SOURCE_FILES = [`${LIB_SRC}/**/*.ts`]

/**
 * An export statement of a value, a re-export included; an interface or a type alias is none. Its TSDoc sits right
 * above it, so where a type has the same name, the type goes below the value.
 */
const VALUE_EXPORT =
  'ExportNamedDeclaration[exportKind="value"]:not([declaration.type=/^TS(Interface|TypeAlias)Declaration$/])'

/** Each value export has a TSDoc summary right above it. The fixer would write an empty comment. */
const TSDOC_ON_VALUE_EXPORTS: Linter.RulesRecord = {
  'jsdoc/require-jsdoc': [
    'error',
    { enableFixer: false, require: { FunctionDeclaration: false }, contexts: [VALUE_EXPORT] },
  ],
  'jsdoc/require-description': ['error', { contexts: [VALUE_EXPORT] }],
}

/** The files with an extname prefix (`x.test.ts`): no export of a lib. */
const NOT_EXPORT_FILES = [`**/*.{${Object.values(repo.extnamePrefixes).flat().join(',')}}.*`]

/** The code of the workspaces, as ESLint's `files` takes it: an array in it is globs that all have to match. */
const WORKSPACE_CODE_FILES = filesOf('workspace').flatMap((glob) => {
  return [...TS_FILES, ...VUE_FILES].map((code) => {
    return [glob, code]
  })
})

const NO_DEFAULT_EXPORT =
  'A file of a lib exports by name, the name of the file, and has no default export: write `export function foo` or `export const foo` in foo.ts, and import it as `import { foo } from ./foo`.'

/** `import()` of a computed path, which the import graph that selects the tests cannot follow. */
const COMPUTED_IMPORT = {
  selector: "ImportExpression[source.type!='Literal']",
  message:
    'import() takes a string literal here: the import graph that selects the tests cannot follow a computed path. Where it has to be computed, say why in an eslint-disable comment.',
}

/** The rules of the unicorn plugin that are errors, with the options they have by default. */
const UNICORN_ERRORS = [
  'consistent-empty-array-spread',
  'new-for-builtins',
  'no-for-loop',
  'no-hex-escape',
  'no-instanceof-builtins',
  'no-lonely-if',
  'no-named-default',
  'no-negated-condition',
  'no-new-buffer',
  'no-single-promise-in-promise-methods',
  'no-typeof-undefined',
  'no-unnecessary-array-flat-depth',
  'no-unnecessary-array-splice-count',
  'no-unnecessary-await',
  'no-unnecessary-polyfills',
  'no-unnecessary-slice-end',
  'no-unreadable-array-destructuring',
  'no-useless-collection-argument',
  'no-useless-error-capture-stack-trace',
  'no-useless-fallback-in-spread',
  'no-useless-length-check',
  'no-useless-promise-resolve-reject',
  'no-useless-spread',
  'no-useless-undefined',
  'no-zero-fractions',
  'numeric-separators-style',
  'prefer-array-find',
  'prefer-array-flat',
  'prefer-array-flat-map',
  'prefer-array-index-of',
  'prefer-array-some',
  'prefer-bigint-literals',
  'prefer-class-fields',
  'prefer-export-from',
  'prefer-global-this',
  'prefer-includes',
  'prefer-math-min-max',
  'prefer-modern-math-apis',
  'prefer-native-coercion-functions',
  'prefer-object-from-entries',
  'prefer-reflect-apply',
  'prefer-set-has',
  'prefer-set-size',
  'prefer-string-replace-all',
  'prefer-switch',
  'prefer-ternary',
  'prefer-type-error',
  'require-array-join-separator',
  'require-module-attributes',
  'require-module-specifiers',
  'string-content',
  'switch-case-braces',
  'throw-new-error',
]

/** What ESLint leaves out: what the query of its files in repo.config.ts leaves out (`'!ignored'`, the .gitignore). */
const eslintFiles = globsOf(tags, ...repo.tools.eslint.files)
if (!eslintFiles.ok) {
  throw new Error(`eslint.config.ts: tools.eslint.files of repo.config.ts has no globs: ${eslintFiles.reason}`)
}

export default defineConfig([
  // What the query of ESLint's files leaves out (.gitignore: node_modules, dist, temp files, worktrees etc.)
  globalIgnores([...eslintFiles.exclude], 'mono/ignored'),
  pluginJs.configs.recommended,
  tseslint.configs.recommended,
  pluginVue.configs['flat/recommended'],
  // Turns off the rules that Prettier's formatting would fight with. Last of the presets, so it wins over them.
  eslintConfigPrettier,

  {
    name: 'mono/language',
    languageOptions: {
      globals: { ...globals.node },
      // The .vue files too: one program of tsconfig.json serves every file, whichever is parsed first
      parserOptions: { project: `./${repo.paths.tsconfig}`, extraFileExtensions: ['.vue'] },
    },
  },

  {
    // The script of a component is TypeScript: the Vue parser hands it to the TypeScript one
    name: 'mono/vue',
    files: VUE_FILES,
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tseslint.parser },
    },
  },

  {
    // The site of apps/work runs in the browser
    name: 'mono/browser',
    files: ['apps/work/site/**'],
    languageOptions: { globals: { ...globals.browser } },
  },

  {
    name: 'mono/javascript',
    files: JS_FILES,
    languageOptions: {
      parserOptions: { project: false },
    },
  },

  {
    name: 'mono/plugins',
    plugins: {
      unicorn: eslintPluginUnicorn,
      jsdoc: eslintPluginJsdoc,
      bemoje: pluginVersionedBySource(bemojePlugin, '@bemoje/eslint'),
    },
  },

  {
    name: 'mono/all-files',
    rules: {
      'bemoje/no-blank-line-between-comment-and-declaration': 'error',
      'bemoje/no-index-imports': 'error',
      'bemoje/no-self-imports': 'error',
      'bemoje/split-imports': 'error',
      'arrow-body-style': ['error', 'always'],
      'no-useless-assignment': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_|^args$',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          vars: 'local',
          args: 'after-used',
          ignoreRestSiblings: true,
        },
      ],
    },
  },

  {
    // `yarn dk vitest precommit` runs the tests that a change affects, and it knows what a file imports from the import
    // graph of the repo, which sees an import() only when its argument is a string. An import of a computed path would
    // be a file whose change selects no test.
    name: 'mono/import-graph',
    ignores: PLAYGROUND_FILES,
    rules: {
      'no-restricted-syntax': ['error', COMPUTED_IMPORT],
    },
  },

  {
    // The strict rules for TypeScript and Vue code. At most four parameters: more are one thing, an object with a type,
    // or a function that does too much. The tests are relaxed, as for the other strict rules: a mock takes the
    // parameters of what it stands in for.
    name: 'mono/typescript',
    files: [...TS_FILES, ...VUE_FILES],
    ignores: RELAXED_FILES,
    rules: {
      '@typescript-eslint/max-params': ['error', { max: 4 }],
      '@typescript-eslint/no-floating-promises': 'error',
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 1000, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 200, skipBlankLines: true, skipComments: true }],
    },
  },

  {
    // Apart from mono/typescript: a component's script keeps the preset's error.
    name: 'mono/typescript-any',
    files: TS_FILES,
    ignores: RELAXED_FILES,
    rules: {
      '@typescript-eslint/no-explicit-any': ['warn', { ignoreRestArgs: true }],
    },
  },

  {
    // For the tests and the playground too.
    name: 'mono/source',
    files: SOURCE_FILES,
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'require-atomic-updates': 'error',
      'dot-notation': 'error',
      'no-extra-bind': 'error',
      'curly': ['error'],
      'no-irregular-whitespace': 'error',
      'no-extra-boolean-cast': 'error',
      'no-throw-literal': 'error',
      'no-unneeded-ternary': 'error',
      'no-useless-computed-key': 'error',
      'prefer-promise-reject-errors': 'error',
      'prefer-template': 'error',
      'preserve-caught-error': ['error', { requireCatchParameter: false }],
    },
  },

  {
    name: 'mono/source-strict',
    files: SOURCE_FILES,
    ignores: RELAXED_FILES,
    rules: {
      'bemoje/no-bare-rethrow': 'error',
      'complexity': ['warn'],
      ...asErrors('unicorn', UNICORN_ERRORS),
      // Lowercase digits in a hex number, as prettier writes them: with the rule's own default (uppercase), each of
      // the two undoes what the other fixed.
      'unicorn/number-literal-case': ['error', { hexadecimalValue: 'lowercase' }],
    },
  },

  {
    // repo.config.ts is the config of this repo: a workspace that is published, or stands on its own, is given what it
    // needs of it by devkit.
    name: 'mono/repo-config',
    files: WORKSPACE_CODE_FILES,
    ignores: filesOf('devkit'),
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`(^|/)repo\.config(\.ts)?$`,
              message: 'Only devkit, libs/monorepo and the configs of the root import repo.config.ts.',
            },
          ],
        },
      ],
    },
  },

  {
    // Each value export of apps/work has a TSDoc summary, as a lib's does: what it does or holds. A component's script
    // exports nothing by name, and its default export, the component, needs none: the .vue files are not here.
    name: 'mono/work-exports',
    files: ['apps/work/src/**/*.ts', 'apps/work/site/src/**/*.ts'],
    ignores: RELAXED_FILES,
    rules: TSDOC_ON_VALUE_EXPORTS,
  },

  {
    // A file of a lib exports by name, the name of the file, and has no default export: the barrel and the `exports` of
    // a lib name its files that way. A rule of one entry replaces the one of an earlier entry, so it holds the import
    // rule of mono/import-graph too.
    name: 'mono/lib-no-default-export',
    files: LIB_SOURCE_FILES,
    ignores: NOT_EXPORT_FILES,
    rules: {
      'no-restricted-syntax': [
        'error',
        COMPUTED_IMPORT,
        { selector: 'ExportDefaultDeclaration', message: NO_DEFAULT_EXPORT },
        { selector: "ExportSpecifier[exported.name='default']", message: NO_DEFAULT_EXPORT },
      ],
    },
  },

  {
    // A lib's exports are the files of its src/ and src/types/: each exports one name, the name of the file, and no
    // two of them have the same name. An index and a file with a semantic extname prefix are not exports.
    name: 'mono/lib-exports',
    files: LIB_EXPORT_FILES,
    ignores: ['**/index.ts', ...NOT_EXPORT_FILES],
    rules: {
      'bemoje/one-named-export': 'error',
      'bemoje/unique-export-names': ['error', { files: LIB_EXPORT_FILES }],
      ...TSDOC_ON_VALUE_EXPORTS,
    },
  },

  {
    // What the presets and the blocks for every file turn on, and the relaxed files do without.
    name: 'mono/relaxed',
    files: RELAXED_CODE_FILES,
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-cond-assign': 'off',
      'no-control-regex': 'off',
      'no-var': 'off',
    },
  },
])

/** The rules of a plugin, each an error: `asErrors('unicorn', ['no-lonely-if'])` is `{ 'unicorn/no-lonely-if': 'error' }`. */
function asErrors(plugin: string, rules: string[]): Record<string, 'error'> {
  return Object.fromEntries(
    rules.map((rule) => {
      return [`${plugin}/${rule}`, 'error']
    })
  )
}

/**
 * The plugin, with a hash of its source as its version. ESLint's cache (--cache) keeps the result of a file for as
 * long as the file and the config stay the same, and of a plugin it compares only the name and the version. The
 * plugin of this repo is loaded from the source of its workspace and not from npm, so a change to a rule applies here
 * at once, with no publish and no new version in between: the hash makes every cached result count no more.
 *
 * @param name - The package name of the plugin's workspace, as it is imported.
 */
function pluginVersionedBySource<T extends ESLint.Plugin>(plugin: T, name: string): T {
  const workspace = findWorkspace(name)
  if (!workspace) {
    throw new Error(`The plugin ${name} is loaded from its source, and no workspace of the repo has that name.`)
  }
  return { ...plugin, meta: { ...plugin.meta, version: hashOfWorkspaceSource(workspace) } }
}
