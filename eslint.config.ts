import type { Linter } from 'eslint'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { bemojePlugin } from '@bemoje/eslint/bemojePlugin'
import { defineConfig } from 'eslint/config'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginComments from '@eslint-community/eslint-plugin-eslint-comments'
import eslintPluginJsdoc from 'eslint-plugin-jsdoc'
import eslintPluginUnicorn from 'eslint-plugin-unicorn'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import fs from 'node:fs'
import { getRepoTags } from './dev/devkit/src/repo/config/getRepoTags.ts'
import { globalIgnores } from 'eslint/config'
import globals from 'globals'
import { globsOf } from '@bemoje/tags/globsOf'
import pluginJs from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import repo from './repo.config.ts'
import tseslint from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

// The globs are those of the tags of repo.config.ts, from the repo root. In ESLint a glob names a folder at any depth
// only with `**/` in front: `*.ts` is the TypeScript files of the root folder alone.

const { tags, placeholders } = getRepoTags(repo)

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

// The TypeScript of the source and tests folders: what the strict rules are for
const SOURCE_FILES = [...filesOf('sourceTs'), ...codeIn(filesOf('testsFolder'), TS_FILES)]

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
const RELAXED_CODE_FILES = codeIn(RELAXED_FILES, [...TS_FILES, ...JS_FILES])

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

/** The code of the workspaces. */
const WORKSPACE_CODE_FILES = codeIn(filesOf('workspace'), [...TS_FILES, ...VUE_FILES])

/** The code of the libs and the apps, which are built and published. */
const BUILT_CODE_FILES = codeIn(filesOf({ or: ['lib', 'app'] }), [...TS_FILES, ...VUE_FILES])

const EVERY_WORKSPACE = `{${Object.values(repo.kinds).join(',')}}/*`

// The files named as tests, wherever they are
const TEST_NAMED_FILES = [`**/*.{${repo.extnamePrefixes.tests.join(',')}}.*`]

// The files named as examples wherever they are, and all of an examples folder
const EXAMPLE_NAMED_FILES = [
  `**/*.${repo.extnamePrefixes.example}.*`,
  `${EVERY_WORKSPACE}/${repo.workspace.examples}/**`,
]

// Where a comment is free
const NO_COMMENT_RULES = [
  `${EVERY_WORKSPACE}/${repo.workspace.tests}/**`,
  `${EVERY_WORKSPACE}/${repo.workspace.examples}/**`,
  `${repo.kinds.dev}/playground/*/**`,
]

// What a comment may name, as no rename in this repo can make it false: a
// product, a name that a tool fixes, a name of a package from outside
const ALLOWED_IN_COMMENTS = [
  'CommonMark',
  'GitHub',
  'JavaScript',
  'Node.js',
  'PowerShell',
  'STATUS_CONTROL_C_EXIT',
  'TypeBox',
  'TypeScript',
  'cmd.exe',
  'macOS',
  'node_modules',
  'package.json',
  'pdf.js',
]

// The tags that say what a signature cannot, and the one for the link to the
// example
const TSDOC_TAGS = ['default', 'deprecated', 'remarks', 'returns', 'see', 'template', 'throws']

const NO_DEFAULT_EXPORT =
  'A file of a lib exports by name, the name of the file, and has no default export: write `export function foo` or `export const foo` in foo.ts, and import it as `import { foo } from ./foo`.'

const REPO_BOUNDARY =
  'src/repo/ of devkit knows the repo and nothing of the command line: it imports no file of devkit outside src/repo/, and not @bemoje/cli.'

/** An import of repo.config.ts. */
const REPO_CONFIG_IMPORT = {
  regex: String.raw`(^|/)repo\.config(\.ts)?$`,
  message: 'Only devkit and the configs of the root import repo.config.ts.',
}

const NO_DEV_IMPORT = `A lib or an app imports nothing of a workspace of ${repo.kinds.dev}/, which runs from its source and is never published.`

/** An import of a dev workspace: by a relative path that climbs out of a lib or an app into dev/, or by its name. */
const DEV_IMPORTS = [
  { regex: String.raw`^(\.\./){3,}${repo.kinds.dev}/`, message: NO_DEV_IMPORT },
  ...placeholders.dev.map((dir) => {
    const packageJson = new URL(`${dir}/${repo.workspace.packageJson}`, import.meta.url)
    const { name } = JSON.parse(fs.readFileSync(packageJson, 'utf8')) as { name: string }
    return { regex: `^${RegExp.escape(name)}(/|$)`, message: NO_DEV_IMPORT }
  }),
]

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
    // The site of dev/work runs in the browser
    name: 'mono/browser',
    files: ['dev/work/site/**'],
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
      '@eslint-community/eslint-comments': eslintPluginComments,
      'unicorn': eslintPluginUnicorn,
      'jsdoc': eslintPluginJsdoc,
      'bemoje': bemojePlugin,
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
          varsIgnorePattern: '^_|^example$',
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
      'no-restricted-imports': ['error', { patterns: [REPO_CONFIG_IMPORT] }],
    },
  },

  {
    // A lib or an app is built and published, a dev workspace runs from its source and is never published: a lib or
    // an app that imported one would need it. The options replace those of mono/repo-config, so they hold its pattern.
    name: 'mono/no-dev-imports',
    files: BUILT_CODE_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: [REPO_CONFIG_IMPORT, ...DEV_IMPORTS] }],
    },
  },

  {
    // src/repo/ of devkit is what it knows of the repo, free of the command line: it imports no other file of devkit and
    // not @bemoje/cli. Its files are one folder deep, so a path that climbs two folders and not five leaves it for devkit.
    name: 'mono/repo-boundary',
    files: ['dev/devkit/src/repo/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^@bemoje/cli(/|$)', message: REPO_BOUNDARY },
            { regex: String.raw`^(\.\./){2}(?!(\.\./){3})`, message: REPO_BOUNDARY },
          ],
        },
      ],
    },
  },

  {
    // Each value export of dev/work has a TSDoc summary, as a lib's does: what it does or holds. A component's script
    // exports nothing by name, and its default export, the component, needs none: the .vue files are not here.
    name: 'mono/work-exports',
    files: ['dev/work/src/**/*.ts', 'dev/work/site/src/**/*.ts', 'dev/work/tests/**/*.ts'],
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
    // vitest runs no other test, so one anywhere else would be left out without a word
    name: 'mono/tests-place',
    files: codeIn(TEST_NAMED_FILES, [...TS_FILES, ...JS_FILES, ...VUE_FILES]),
    ignores: filesOf('test'),
    rules: refuseFile(
      `A test file is a .ts file in ${repo.workspace.tests}/ of its workspace, in the same folders as what it tests has in ${repo.workspace.src}/.`
    ),
  },

  {
    name: 'mono/examples-place',
    files: codeIn(EXAMPLE_NAMED_FILES, [...TS_FILES, ...JS_FILES, ...VUE_FILES]),
    ignores: filesOf('example'),
    rules: refuseFile(
      `${repo.workspace.examples}/ of a workspace holds its example files and nothing else, each named <name>.${repo.extnamePrefixes.example}.ts, and they are nowhere else.`
    ),
  },

  {
    // An example imports its own lib as a user of the lib does
    name: 'mono/examples',
    files: filesOf('example'),
    rules: { 'bemoje/no-self-imports': 'off' },
  },

  {
    name: 'mono/example-link',
    rules: {
      'bemoje/example-link': [
        'warn',
        {
          source: repo.workspace.src,
          examples: repo.workspace.examples,
          prefix: repo.extnamePrefixes.example,
        },
      ],
    },
  },

  {
    name: 'mono/tsdoc-tags',
    ignores: NO_COMMENT_RULES,
    rules: {
      'jsdoc/no-restricted-syntax': [
        'warn',
        {
          contexts: [
            {
              comment: 'JsdocBlock:has(JsdocTag[tag="example"])',
              context: 'any',
              message:
                'An example is a file, which the gates run: write examples/<name>.example.ts, and `yarn dk run-examples` links it.',
            },
            {
              comment: 'JsdocBlock:has(JsdocTag[tag="param"])',
              context: 'any',
              message:
                'No @param, which names the parameter: what is to be said of one is the TSDoc on the parameter.',
            },
            {
              comment: 'JsdocBlock:has(JsdocTag[rawType!=""])',
              context: 'any',
              message: 'A tag holds no type: the signature says it.',
            },
            {
              comment: `JsdocBlock:has(JsdocTag:not([tag=/^(example|param|${TSDOC_TAGS.join('|')})$/]))`,
              context: 'any',
              message: `A tag says what the signature cannot: @${TSDOC_TAGS.join(', @')}.`,
            },
          ],
        },
      ],
    },
  },

  {
    // Where comments are ruled: no unfinished work noted, no directive but for
    // one line, and a TSDoc that says more than its name
    name: 'mono/all-comments',
    ignores: NO_COMMENT_RULES,
    linterOptions: { reportUnusedDisableDirectives: 'warn' },
    rules: {
      '@eslint-community/eslint-comments/no-restricted-disable': ['warn', '@typescript-eslint/ban-ts-comment'],
      '@eslint-community/eslint-comments/no-use': ['warn', { allow: ['eslint-disable-next-line'] }],
      '@typescript-eslint/ban-ts-comment': ['warn', { 'ts-expect-error': false }],
      'bemoje/no-template-disable': 'warn',
      'jsdoc/check-template-names': 'warn',
      // A default is often punctuation, which has no words to tell from the name
      'jsdoc/informative-docs': ['warn', { excludedTags: ['default'] }],
      'jsdoc/no-bad-blocks': 'warn',
      'jsdoc/no-types': 'warn',
      'no-warning-comments': [
        'warn',
        { terms: ['todo', 'fixme', 'xxx', 'hack'], location: 'start', decoration: ['*', '-', '/'] },
      ],
      'unicorn/no-abusive-eslint-disable': 'warn',
    },
  },

  {
    name: 'mono/own-comments',
    ignores: [...NO_COMMENT_RULES, `${repo.kinds.dev}/**`, `${repo.kinds.app}/**`, '*.{ts,cjs}'],
    rules: {
      'bemoje/max-comment-line-length': 'warn',
      'bemoje/no-banner-comments': 'warn',
      'bemoje/no-code-names-in-comments': ['warn', { allow: ALLOWED_IN_COMMENTS }],
      'bemoje/tsdoc-only-on-exports': 'warn',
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

// The code in the globs, as ESLint takes it: globs in one array all must match
function codeIn(globs: string[], codeGlobs: string[]): string[][] {
  return globs.flatMap((glob) => {
    return codeGlobs.map((code) => {
      return [glob, code]
    })
  })
}

// The rules that refuse a file as a whole, with why
function refuseFile(message: string): Linter.RulesRecord {
  return { 'no-restricted-syntax': ['error', { selector: 'Program', message }] }
}

/** The rules of a plugin, each an error: `asErrors('unicorn', ['no-lonely-if'])` is `{ 'unicorn/no-lonely-if': 'error' }`. */
function asErrors(plugin: string, rules: string[]): Record<string, 'error'> {
  return Object.fromEntries(
    rules.map((rule) => {
      return [`${plugin}/${rule}`, 'error']
    })
  )
}
