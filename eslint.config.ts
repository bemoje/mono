import type { ESLint } from 'eslint'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { bemojePlugin } from '@bemoje/eslint/bemojePlugin'
import { createHash } from 'node:crypto'
import { defineConfig } from 'eslint/config'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginJsdoc from 'eslint-plugin-jsdoc'
import eslintPluginUnicorn from 'eslint-plugin-unicorn'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import fs from 'node:fs'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { globalIgnores } from 'eslint/config'
import globals from 'globals'
import { globsOf } from '@bemoje/tags/globsOf'
import { isTestFile } from '@bemoje/monorepo/isTestFile'
import pluginJs from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import repo from './repo.config.ts'
import tseslint from 'typescript-eslint'
import unusedImports from 'eslint-plugin-unused-imports'
import vueParser from 'vue-eslint-parser'

// The globs are those of the tags of repo.config.ts, from the repo root. In ESLint a glob names a folder at any depth
// only with `**/` in front: `*.ts` is the TypeScript files of the root folder alone.

const tags = getRepoTags(import.meta.dirname, repo).tags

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

/** The playground (the tag `playground`): tried out by hand, and not part of the import graph of `dk run`. */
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

/** `import()` of a computed path, which the import graph that `dk run` decides from cannot follow. */
const COMPUTED_IMPORT = {
  selector: "ImportExpression[source.type!='Literal']",
  message:
    'import() takes a string literal here: the import graph that `dk run` decides from cannot follow a computed path. Where it has to be computed, say why in an eslint-disable comment.',
}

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
      'unused-imports': unusedImports,
      'unicorn': eslintPluginUnicorn,
      'jsdoc': eslintPluginJsdoc,
      'bemoje': pluginVersionedBySource(bemojePlugin, '@bemoje/eslint'),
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
      // Each value export has a TSDoc summary right above it. The fixer would write an empty comment.
      'jsdoc/require-jsdoc': [
        'error',
        { enableFixer: false, require: { FunctionDeclaration: false }, contexts: [VALUE_EXPORT] },
      ],
      'jsdoc/require-description': ['error', { contexts: [VALUE_EXPORT] }],
    },
  },

  {
    // Each value export of apps/work has a TSDoc summary, as a lib's does: what it does or holds. A component's script
    // exports nothing by name, and its default export, the component, needs none: the .vue files are not here.
    name: 'mono/work-exports',
    files: ['apps/work/src/**/*.ts', 'apps/work/site/src/**/*.ts'],
    ignores: RELAXED_FILES,
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        { enableFixer: false, require: { FunctionDeclaration: false }, contexts: [VALUE_EXPORT] },
      ],
      'jsdoc/require-description': ['error', { contexts: [VALUE_EXPORT] }],
    },
  },

  {
    // At most three parameters: more are one thing, an object with a type, or a function that does too much. A warning
    // until the rest of the repo keeps it; an error in apps/work, below. The tests are relaxed, as for the other strict
    // rules: a mock takes the parameters of what it stands in for.
    name: 'mono/max-params-warn',
    files: [...TS_FILES, ...VUE_FILES],
    ignores: RELAXED_FILES,
    rules: {
      '@typescript-eslint/max-params': ['error', { max: 4 }],
    },
  },

  {
    name: 'mono/all-files',
    rules: {
      'bemoje/no-blank-line-between-comment-and-declaration': 'error',
      'bemoje/no-index-imports': 'error',
      'bemoje/split-imports': 'error',
      'unused-imports/no-unused-imports': 'off',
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
    // `yarn dk run` skips a test or a lint of a file when nothing the file imports changed, and it knows what a file
    // imports from the import graph of the repo, which sees an import() only when its argument is a string. An import
    // of a computed path would be a file that no task looks at again when it changes.
    name: 'mono/import-graph',
    ignores: PLAYGROUND_FILES,
    rules: {
      'no-restricted-syntax': ['error', COMPUTED_IMPORT],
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
    name: 'mono/typescript',
    files: TS_FILES,
    ignores: RELAXED_FILES,
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': ['warn', { ignoreRestArgs: true }],
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 1000, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 200, skipBlankLines: true, skipComments: true }],
    },
  },

  {
    // For the tests and the playground too.
    name: 'mono/source',
    files: SOURCE_FILES,
    rules: {
      'bemoje/no-self-imports': 'error',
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
      'unicorn/consistent-empty-array-spread': ['error'],
      'unicorn/new-for-builtins': ['error'],
      'unicorn/no-for-loop': ['error'],
      'unicorn/no-hex-escape': ['error'],
      'unicorn/no-instanceof-builtins': ['error'],
      'unicorn/no-lonely-if': ['error'],
      'unicorn/no-named-default': ['error'],
      'unicorn/no-negated-condition': ['error'],
      'unicorn/no-new-buffer': ['error'],
      'unicorn/no-single-promise-in-promise-methods': ['error'],
      'unicorn/no-typeof-undefined': ['error'],
      'unicorn/no-unnecessary-array-flat-depth': ['error'],
      'unicorn/no-unnecessary-array-splice-count': ['error'],
      'unicorn/no-unnecessary-await': ['error'],
      'unicorn/no-unnecessary-polyfills': ['error'],
      'unicorn/no-unnecessary-slice-end': ['error'],
      'unicorn/no-unreadable-array-destructuring': ['error'],
      'unicorn/no-useless-collection-argument': ['error'],
      'unicorn/no-useless-error-capture-stack-trace': ['error'],
      'unicorn/no-useless-fallback-in-spread': ['error'],
      'unicorn/no-useless-length-check': ['error'],
      'unicorn/no-useless-promise-resolve-reject': ['error'],
      'unicorn/no-useless-spread': ['error'],
      'unicorn/no-useless-undefined': ['error'],
      'unicorn/no-zero-fractions': ['error'],
      // Lowercase digits in a hex number, as prettier writes them: with the rule's own default (uppercase), each of
      // the two undoes what the other fixed.
      'unicorn/number-literal-case': ['error', { hexadecimalValue: 'lowercase' }],
      'unicorn/numeric-separators-style': ['error'],
      'unicorn/prefer-array-find': ['error'],
      'unicorn/prefer-array-flat': ['error'],
      'unicorn/prefer-array-flat-map': ['error'],
      'unicorn/prefer-array-index-of': ['error'],
      'unicorn/prefer-array-some': ['error'],
      'unicorn/prefer-bigint-literals': ['error'],
      'unicorn/prefer-class-fields': ['error'],
      'unicorn/prefer-export-from': ['error'],
      'unicorn/prefer-global-this': ['error'],
      'unicorn/prefer-includes': ['error'],
      'unicorn/prefer-math-min-max': ['error'],
      'unicorn/prefer-modern-math-apis': ['error'],
      'unicorn/prefer-native-coercion-functions': ['error'],
      'unicorn/prefer-object-from-entries': ['error'],
      'unicorn/prefer-reflect-apply': ['error'],
      'unicorn/prefer-set-has': ['error'],
      'unicorn/prefer-set-size': ['error'],
      'unicorn/prefer-string-replace-all': ['error'],
      'unicorn/prefer-switch': ['error'],
      'unicorn/prefer-ternary': ['error'],
      'unicorn/prefer-type-error': ['error'],
      'unicorn/require-array-join-separator': ['error'],
      'unicorn/require-module-attributes': ['error'],
      'unicorn/require-module-specifiers': ['error'],
      'unicorn/string-content': ['error'],
      'unicorn/switch-case-braces': ['error'],
      'unicorn/throw-new-error': ['error'],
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

/**
 * The plugin, with a hash of its source as its version. ESLint's cache (--cache) keeps the result of a file for as
 * long as the file and the config stay the same, and of a plugin it compares only the name and the version. The
 * plugin of this repo is loaded from the source of its workspace and not from npm, so a change to a rule applies here
 * at once, with no publish and no new version in between: the hash makes every cached result count no more.
 *
 * @param name - The package name of the plugin's workspace, as it is imported.
 */
function pluginVersionedBySource<T extends ESLint.Plugin>(plugin: T, name: string): T {
  const workspace = findWorkspace(name, getWorkspaces(import.meta.dirname))
  if (!workspace) {
    throw new Error(`The plugin ${name} is loaded from its source, and no workspace of the repo has that name.`)
  }
  const dir = workspace.srcDir
  const hash = createHash('sha1')
  for (const file of fs.readdirSync(workspace.absolute(dir), { recursive: true, encoding: 'utf8' }).sort()) {
    if (file.endsWith('.ts') && !isTestFile(file)) {
      hash.update(file).update(fs.readFileSync(workspace.absolute(`${dir}/${file}`)))
    }
  }
  return { ...plugin, meta: { ...plugin.meta, version: hash.digest('hex') } }
}
