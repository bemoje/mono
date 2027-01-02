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

// The globs are those of the tags in the repo's config, from the repo root. In
// ESLint a glob names a directory at any depth only with `**/` in front:
// `*.ts` is the TypeScript files of the root directory alone.

const { tags, placeholders } = getRepoTags()

// The globs of a query of the tags that a config block takes as the files it
// holds for or leaves out. Only a query that leaves out nothing has them; any
// other is an error of this file: declare a tag that says the files.
function filesOf(...query: TagQuery<(typeof tags.names)[number]>[]): string[] {
  const globs = globsOf(tags, ...query)
  if (!globs.ok || globs.exclude.length) {
    const reason = globs.ok ? `it leaves out ${globs.exclude.join(' ')}` : globs.reason
    throw new Error(
      `${repo.root.eslintConfig}: the files of ${formatTagQuery(query)} are no list of globs: ${reason}`
    )
  }
  return [...globs.include]
}

const TS_FILES = filesOf('ts')
const JS_FILES = filesOf('js')
const VUE_FILES = filesOf('vue')

const WORK_SITE = `${repo.root.workWorkspace}/site`

const DEVKIT_SOURCE_FILES = `${repo.root.devkitWorkspace}/${repo.workspace.src}/**/*.ts`
const WORK_SOURCE_FILES = `${repo.root.workWorkspace}/${repo.workspace.src}/**/*.ts`

// Where Vue is written: the components, and the TypeScript of the site made
// with it
const VUE_CODE_FILES = [...VUE_FILES, `${WORK_SITE}/**/*.ts`] as const

// The rules of the Vue preset hold for the files of Vue code alone: on every
// other file they only cost time
const VUE_PRESET = pluginVue.configs['flat/recommended'].map((block) => {
  return block.rules && !block.files ? { ...block, files: [...VUE_CODE_FILES] } : block
})

// The TypeScript of the source and tests directories: what the strict rules
// are for
const SOURCE_FILES = [...filesOf('source'), ...codeIn(filesOf('testsDirectory'), TS_FILES)] as const

// Tried out by hand, and not part of the import graph that selects the tests
const PLAYGROUND_FILES = filesOf('playground')

// The files that the rules for source files are not for: the tests, the
// playground and the config files (this one among them)
const RELAXED_FILES = filesOf({ or: ['test', 'playground', 'codeConfig'] })

// The relaxed files that are code, as the files of a config block: an array in
// them is globs that all have to match. Such a glob makes ESLint lint what it
// matches when it is given a directory, so a block names code only (the
// playground holds other files too).
const RELAXED_CODE_FILES = codeIn(RELAXED_FILES, [...TS_FILES, ...JS_FILES])

const LIB_SRC = `${repo.kinds.lib}/*/${repo.workspace.src}`

// One export a file, named as the file
const LIB_EXPORT_FILES = [`${LIB_SRC}/*.ts`, `${LIB_SRC}/${repo.workspace.types}/*.ts`] as const

const LIB_SOURCE_FILES = [`${LIB_SRC}/**/*.ts`] as const

// An export statement of a value, a re-export included; an interface or a type
// alias is none. Its TSDoc sits right above it, so where a type has the same
// name, the type goes below the value.
const VALUE_EXPORT =
  'ExportNamedDeclaration[exportKind="value"]:not([declaration.type=/^TS(Interface|TypeAlias)Declaration$/])'

// Each value export has a TSDoc summary right above it. The fixer would write
// an empty comment, so it is off.
const TSDOC_ON_VALUE_EXPORTS: Readonly<Linter.RulesRecord> = {
  'jsdoc/require-jsdoc': [
    'error',
    { enableFixer: false, require: { FunctionDeclaration: false }, contexts: [VALUE_EXPORT] },
  ],
  'jsdoc/require-description': ['error', { contexts: [VALUE_EXPORT] }],
}

// A file with an extname prefix, as a test has, is no export of a lib
const NOT_EXPORT_FILES = [`**/*.{${Object.values(repo.extnamePrefixes).flat().join(',')}}.*`] as const

const WORKSPACE_CODE_FILES = codeIn(filesOf('workspace'), [...TS_FILES, ...VUE_FILES])

// What is built and published
const BUILT_CODE_FILES = codeIn(filesOf({ or: ['lib', 'app'] }), [...TS_FILES, ...VUE_FILES])

const EVERY_WORKSPACE = `{${Object.values(repo.kinds).join(',')}}/*`

// The files named as tests, wherever they are
const TEST_NAMED_FILES = [`**/*.{${repo.extnamePrefixes.tests.join(',')}}.*`] as const

// The tests of types: what the typecheck decides is in them
const TYPINGS_TEST_FILES = [`**/*.typings.{${repo.extnamePrefixes.tests.join(',')}}.ts`] as const

// The files named as examples wherever they are, and all of an
// examples directory
const EXAMPLE_NAMED_FILES = [
  `**/*.${repo.extnamePrefixes.example}.*`,
  `${EVERY_WORKSPACE}/${repo.workspace.examples}/**`,
] as const

// Where a comment is free
const NO_COMMENT_RULES = [
  `${EVERY_WORKSPACE}/${repo.workspace.tests}/**`,
  `${EVERY_WORKSPACE}/${repo.workspace.examples}/**`,
  `${repo.root.playground}/*/**`,
] as const

// What a comment may name, as no rename in this repo can make it false: a
// product, a name that a tool fixes, a name of a package from outside
const ALLOWED_IN_COMMENTS = [
  'CommonJS',
  'CommonMark',
  'DefinitelyTyped',
  'ESLint',
  'FORCE_COLOR',
  'GitHub',
  'JavaScript',
  'LinkedIn',
  'NO_COLOR',
  'Node.js',
  'PowerShell',
  'STATUS_CONTROL_C_EXIT',
  'TSDoc',
  'TypeBox',
  'TypeScript',
  'VSCode',
  'cmd.exe',
  'macOS',
  'pdf.js',
  repo.root.nodeModules,
  repo.root.packageJson,
  repo.root.tsconfig,
  repo.root.lockfile,
] as const

// What a path of this repo is known by in a comment, where its shape does not
// tell
const OWN_NAMES = {
  directories: [
    ...Object.values(repo.kinds),
    repo.root.githooks,
    repo.root.changesets,
    repo.root.dist,
    repo.root.cache,
  ],
  scope: '@bemoje',
} as const

const ROOT_PACKAGE_JSON = new URL(repo.root.packageJson, import.meta.url)
const { scripts } = JSON.parse(fs.readFileSync(ROOT_PACKAGE_JSON, 'utf8')) as { scripts: object }

// The commands of this repo, which a comment names by what they are for
const OWN_COMMANDS = [
  'dk',
  ...Object.keys(scripts).map((script) => {
    return `yarn ${script}`
  }),
] as const

// The tags that say what a signature cannot, and the one for the link to the
// example
const TSDOC_TAGS = ['default', 'deprecated', 'remarks', 'returns', 'see', 'template', 'throws'] as const

// What no-unused-vars takes as used though it is not
const UNUSED_VARS = {
  argsIgnorePattern: '^_|^args$',
  varsIgnorePattern: '^_|^example$',
  caughtErrorsIgnorePattern: '^_',
  destructuredArrayIgnorePattern: '^_',
  vars: 'local',
  args: 'after-used',
  ignoreRestSiblings: true,
} as const

const NO_DEFAULT_EXPORT =
  'A file of a lib exports by name, the name of the file, and has no default export: write `export function foo` or `export const foo` in foo.ts, and import it as `import { foo } from ./foo`.'

const REPO_BOUNDARY =
  'src/repo/ of devkit knows the repo and nothing of the command line: it imports no file of devkit outside src/repo/, and not @bemoje/cli.'

const ONE_THREAD =
  'The work app has no thread of its own: on Windows a process started while another thread starts a git holds the pipe of that git, and the wait for the git lasts as long as that process. Start a process, as startPageProcess does.'

const REPO_CONFIG_IMPORT = {
  regex: String.raw`(^|/)repo\.config(\.ts)?$`,
  message: `Only devkit and the configs of the root import ${repo.root.repoConfig}.`,
} as const

const NO_DEV_IMPORT = `A lib or an app imports nothing of a workspace of ${repo.kinds.dev}/, which runs from its source and is never published.`

// By a relative path that climbs out of a lib or an app into the dev directory,
// or by the name of the workspace
const DEV_IMPORTS = [
  { regex: String.raw`^(\.\./){3,}${repo.kinds.dev}/`, message: NO_DEV_IMPORT },
  ...placeholders.dev.map((dir) => {
    const packageJson = new URL(`${dir}/${repo.workspace.packageJson}`, import.meta.url)
    const { name } = JSON.parse(fs.readFileSync(packageJson, 'utf8')) as { name: string }
    return { regex: `^${RegExp.escape(name)}(/|$)`, message: NO_DEV_IMPORT }
  }),
] as const

const COMPUTED_IMPORT = {
  selector: "ImportExpression[source.type!='Literal']",
  message:
    'import() takes a string literal here: the import graph that selects the tests cannot follow a computed path. Where it has to be computed, say why in an eslint-disable comment.',
} as const

// The text of code, but for the module an import names, which is a literal
const TEXTS = [
  ':not(ImportDeclaration, ImportExpression, ExportNamedDeclaration, ExportAllDeclaration, TSImportType) > Literal[value=%]',
  'TemplateElement[value.cooked=%]',
] as const

// Errors, with the options they have by default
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
] as const

// The query of ESLint's files in the repo's config says what it leaves out
const eslintFiles = globsOf(tags, ...repo.tools.eslint.files)
if (!eslintFiles.ok) {
  throw new Error(
    `${repo.root.eslintConfig}: tools.eslint.files of ${repo.root.repoConfig} has no globs: ${eslintFiles.reason}`
  )
}

export default defineConfig([
  // What git ignores: node_modules, builds, temp files, worktrees and the like
  globalIgnores([...eslintFiles.exclude], 'mono/ignored'),
  pluginJs.configs.recommended,
  tseslint.configs.recommended,
  VUE_PRESET,
  // Turns off the rules that Prettier's formatting would fight with. Last of
  // the presets, so it wins over them.
  eslintConfigPrettier,

  {
    name: 'mono/language',
    languageOptions: {
      globals: { ...globals.node },
      // The .vue files too: one TypeScript program serves every file, whichever
      // is parsed first
      parserOptions: { project: `./${repo.root.tsconfig}`, extraFileExtensions: ['.vue'] },
    },
  },

  {
    // The script of a component is TypeScript: the Vue parser hands it to the
    // TypeScript one
    name: 'mono/vue',
    files: VUE_FILES,
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tseslint.parser },
    },
  },

  {
    // The site of the work app runs in the browser
    name: 'mono/browser',
    files: [`${WORK_SITE}/**`],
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
      '@typescript-eslint/no-unused-vars': ['error', UNUSED_VARS],
    },
  },

  {
    // The gate before a commit runs the tests that a change affects, and it
    // knows what a file imports from the import graph of the repo, which sees a
    // dynamic import only when its argument is a string. An import of a
    // computed path would be a file whose change selects no test.
    name: 'mono/import-graph',
    ignores: PLAYGROUND_FILES,
    rules: {
      'no-restricted-syntax': ['error', COMPUTED_IMPORT],
    },
  },

  {
    // A later block replaces the options of a rule, so the ban on a computed
    // import is here again.
    name: 'mono/root-names',
    files: [DEVKIT_SOURCE_FILES, '*.ts'],
    ignores: [repo.root.repoConfig],
    rules: {
      'no-restricted-syntax': [
        'error',
        COMPUTED_IMPORT,
        ...rootNamesAsText((key) => {
          return `read root.${key} of it, or what it has for a workspace`
        }),
      ],
    },
  },

  {
    // The work app imports no config of the repo: devkit hands it the names
    name: 'mono/work-root-names',
    files: [WORK_SOURCE_FILES, `${WORK_SITE}/**/*.ts`, `${WORK_SITE}/**/*.vue`],
    rules: {
      'no-restricted-syntax': [
        'error',
        COMPUTED_IMPORT,
        ...rootNamesAsText(() => {
          return 'the work app takes it from WORK_APP_PATHS of devkit'
        }),
      ],
    },
  },

  {
    // The strict rules for TypeScript and Vue code. The tests are relaxed.
    name: 'mono/typescript',
    files: [...TS_FILES, ...VUE_FILES],
    ignores: RELAXED_FILES,
    rules: {
      'bemoje/no-positional-boolean': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 1000, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 200, skipBlankLines: true, skipComments: true }],
    },
  },

  {
    // How code is laid out, in the tests too
    name: 'mono/code-shape',
    files: [...TS_FILES, ...VUE_FILES],
    ignores: PLAYGROUND_FILES,
    rules: {
      'bemoje/boolean-option-off-by-default': 'error',
      'bemoje/helper-below-caller': 'error',
      'bemoje/no-data-interface': 'error',
      'bemoje/readonly-table': 'error',
    },
  },

  {
    // What is exported has its types written out, also by what only tests use
    name: 'mono/boundary-types',
    files: [...TS_FILES, ...VUE_FILES],
    ignores: [...PLAYGROUND_FILES, ...filesOf('test')],
    rules: {
      'bemoje/typed-default-parameter': 'error',
      // What is typed any is another rule's matter
      '@typescript-eslint/explicit-module-boundary-types': ['error', { allowArgumentsExplicitlyTypedAsAny: true }],
    },
  },

  {
    // A test is named by what it tests, and asserts
    name: 'mono/tests',
    files: filesOf('test'),
    rules: {
      'bemoje/describe-by-name': 'error',
    },
  },

  {
    // The typecheck asserts in a test of types
    name: 'mono/test-assertions',
    files: filesOf('test'),
    ignores: [...TYPINGS_TEST_FILES, `${EVERY_WORKSPACE}/${repo.workspace.tests}/${repo.workspace.types}/**`],
    rules: {
      'bemoje/no-test-without-assertion': ['error', { assertions: ['expect*', 'assert*', 'waitFor'] }],
    },
  },

  {
    // On Windows a removal of node does not wait for a child process that still
    // holds a file, and the test then fails by its cleanup
    name: 'mono/tests-removal',
    files: codeIn(filesOf('testsDirectory'), TS_FILES),
    rules: {
      'bemoje/no-removal-without-waiting': 'error',
    },
  },

  {
    // A chain of command definitions does nothing: its length measures nothing
    name: 'mono/devkit-cli',
    files: [`${repo.root.devkitWorkspace}/${repo.workspace.src}/cli.ts`],
    rules: { 'max-lines-per-function': 'off' },
  },

  {
    // An action is wired in one line: a block body would make it three
    name: 'mono/devkit-cli-actions',
    files: ['cli.ts', 'actions.ts'].map((file) => {
      return `${repo.root.devkitWorkspace}/${repo.workspace.src}/${file}`
    }),
    rules: { 'arrow-body-style': 'off' },
  },

  {
    // In a block of its own, without the .vue files: a component's script keeps
    // the preset's error.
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
    files: [...SOURCE_FILES],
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
    files: [...SOURCE_FILES],
    ignores: RELAXED_FILES,
    rules: {
      'bemoje/no-bare-rethrow': 'error',
      'complexity': ['warn'],
      ...asErrors('unicorn', UNICORN_ERRORS),
      // Lowercase digits in a hex number, as prettier writes them: with the
      // rule's own default (uppercase), each of the two undoes what the other
      // fixed.
      'unicorn/number-literal-case': ['error', { hexadecimalValue: 'lowercase' }],
    },
  },

  {
    // The config of this repo is not for a workspace that is published or
    // stands on its own: devkit gives it what it needs of it.
    name: 'mono/repo-config',
    files: WORKSPACE_CODE_FILES,
    ignores: [`${repo.root.devkitWorkspace}/**`],
    rules: {
      'no-restricted-imports': ['error', { patterns: [REPO_CONFIG_IMPORT] }],
    },
  },

  {
    // A lib or an app is built and published, a dev workspace runs from its
    // source and is never published: a lib or an app that imported one would
    // need it. A later block replaces the options of a rule, so the pattern
    // that keeps the repo's config out is here again.
    name: 'mono/no-dev-imports',
    files: BUILT_CODE_FILES,
    rules: {
      'no-restricted-imports': ['error', { patterns: [REPO_CONFIG_IMPORT, ...DEV_IMPORTS] }],
    },
  },

  {
    // What devkit knows of the repo is free of the command line: it imports no
    // other file of devkit and not the CLI lib. Its files are one
    // directory deep, so a path that climbs two directories and not five
    // leaves it for devkit.
    name: 'mono/repo-boundary',
    files: [`${repo.root.devkitWorkspace}/${repo.workspace.src}/repo/**/*.ts`],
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
    // Devkit and the work app write and remove nothing outside the
    // directory they work for, also not through a link
    name: 'mono/dev-fs-writes',
    files: [DEVKIT_SOURCE_FILES, WORK_SOURCE_FILES],
    rules: {
      'bemoje/no-unchecked-fs-writes': ['error', { write: ['resolveWritable'], remove: ['resolveRemovable'] }],
    },
  },

  {
    // All that a process of the work app starts is started by its one thread. A
    // later block replaces the options of a rule, so the pattern that keeps
    // the repo's config out is here again.
    name: 'mono/work-one-thread',
    files: [WORK_SOURCE_FILES],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [REPO_CONFIG_IMPORT, { regex: '^(node:)?worker_threads$', message: ONE_THREAD }] },
      ],
    },
  },

  {
    // Each value export of the work app has a TSDoc summary, as a lib's does:
    // what it does or holds. A component's script exports nothing by name, and
    // its default export, the component, needs none: the .vue files are not
    // here.
    name: 'mono/work-exports',
    files: [
      WORK_SOURCE_FILES,
      `${WORK_SITE}/${repo.workspace.src}/**/*.ts`,
      `${repo.root.workWorkspace}/${repo.workspace.tests}/**/*.ts`,
    ],
    ignores: RELAXED_FILES,
    rules: TSDOC_ON_VALUE_EXPORTS,
  },

  {
    // A file of a lib exports by name, the name of the file, and has no default
    // export: a lib's barrel and its package exports name its files that way. A
    // later block replaces the options of a rule, so the ban on a computed
    // import is here again.
    name: 'mono/lib-no-default-export',
    files: [...LIB_SOURCE_FILES],
    ignores: [...NOT_EXPORT_FILES],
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
    // Each file that is an export of a lib exports one name, the name of the
    // file, and no two of them have the same name. An index and a file with a
    // semantic extname prefix are not exports.
    name: 'mono/lib-exports',
    files: [...LIB_EXPORT_FILES],
    ignores: ['**/index.ts', ...NOT_EXPORT_FILES],
    rules: {
      'bemoje/one-named-export': 'error',
      'bemoje/unique-export-names': ['error', { files: LIB_EXPORT_FILES }],
      ...TSDOC_ON_VALUE_EXPORTS,
    },
  },

  {
    // vitest runs no other test, so one anywhere else would be left out without
    // a word
    name: 'mono/tests-place',
    files: codeIn(TEST_NAMED_FILES, [...TS_FILES, ...JS_FILES, ...VUE_FILES]),
    ignores: filesOf('test'),
    rules: refuseFile(
      `A test file is a .ts file in ${repo.workspace.tests}/ of its workspace, in the same directories as what it tests has in ${repo.workspace.src}/.`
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
    ignores: [...NO_COMMENT_RULES],
    rules: {
      'bemoje/tsdoc-tags': [
        'warn',
        {
          allow: TSDOC_TAGS,
          refuse: {
            example:
              'No @example: write up to five lines in a fenced code block, and a longer example as examples/<name>.example.ts, which `yarn dk run-examples` runs and links.',
            param:
              'No @param, which names the parameter: what is to be said of one is the TSDoc on the parameter.',
          },
        },
      ],
    },
  },

  {
    // Where comments are ruled: no unfinished work noted, no directive but for
    // one line, and a TSDoc that says more than its name
    name: 'mono/all-comments',
    ignores: [...NO_COMMENT_RULES],
    linterOptions: { reportUnusedDisableDirectives: 'warn' },
    rules: {
      '@eslint-community/eslint-comments/no-restricted-disable': ['warn', '@typescript-eslint/ban-ts-comment'],
      '@eslint-community/eslint-comments/no-use': ['warn', { allow: ['eslint-disable-next-line'] }],
      '@typescript-eslint/ban-ts-comment': ['warn', { 'ts-expect-error': false }],
      'bemoje/no-template-disable': 'warn',
      'jsdoc/check-template-names': 'warn',
      // A default is often punctuation, which has no words to tell from the
      // name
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
    // Two are errors, alone among the comment rules: a name that a rename
    // leaves false, and a long example, which no gate runs here
    name: 'mono/own-comments',
    ignores: [...NO_COMMENT_RULES],
    rules: {
      'bemoje/max-comment-line-length': 'warn',
      'bemoje/max-tsdoc-example-lines': 'error',
      'bemoje/no-banner-comments': 'warn',
      'bemoje/no-unresolved-names-in-comments': [
        'error',
        { allow: ALLOWED_IN_COMMENTS, commands: OWN_COMMANDS, ...OWN_NAMES },
      ],
      'bemoje/tsdoc-only-on-exports': 'warn',
    },
  },

  {
    // What the presets and the blocks for every file turn on, and the relaxed
    // files do without.
    name: 'mono/relaxed',
    files: RELAXED_CODE_FILES,
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-cond-assign': 'off',
      'no-control-regex': 'off',
      'no-var': 'off',
    },
  },

  {
    // A test declares a parameter for what it says of the function: only what
    // else is not used is dead
    name: 'mono/unused-in-tests',
    files: codeIn(filesOf('testsDirectory'), TS_FILES),
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { ...UNUSED_VARS, args: 'none' }],
    },
  },

  {
    // Tried out by hand, and a test of types declares what only a type reads
    name: 'mono/unused-free',
    files: [...codeIn(PLAYGROUND_FILES, [...TS_FILES, ...JS_FILES]), ...TYPINGS_TEST_FILES],
    rules: { '@typescript-eslint/no-unused-vars': 'off' },
  },
])

// A name of the root, written where it is to be read from the repo's config. A
// name of letters alone is left out: it is too often another word.
function rootNamesAsText(whereToRead: (key: string) => string): { selector: string; message: string }[] {
  return pathsIn(repo.root)
    .filter(({ path }) => {
      return !/^[a-z]+$/i.test(path)
    })
    .flatMap(({ key, path }) => {
      const wholeName = String.raw`/(?<![\w.@-])${RegExp.escape(path)}(?![\w-]|\.\w)/`
      return TEXTS.map((selector) => {
        return {
          selector: selector.replace('%', () => {
            return wholeName
          }),
          message: `${path} is a name that ${repo.root.repoConfig} holds: ${whereToRead(key)}.`,
        }
      })
    })
}

// Each path in a part of the repo's config, with its key
function pathsIn(part: object, prefix = ''): { key: string; path: string }[] {
  return Object.entries(part).flatMap(([name, value]: [string, string | object]) => {
    const key = `${prefix}${name}`
    return typeof value === 'string' ? [{ key, path: value }] : pathsIn(value, `${key}.`)
  })
}

// The code in the globs, as ESLint takes it: globs in one array all must match
function codeIn(globs: readonly string[], codeGlobs: readonly string[]): string[][] {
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

// The rules of a plugin, each an error, under the plugin's prefix
function asErrors(plugin: string, rules: readonly string[]): Record<string, 'error'> {
  return Object.fromEntries(
    rules.map((rule) => {
      return [`${plugin}/${rule}`, 'error']
    })
  )
}
