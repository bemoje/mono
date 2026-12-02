import { createHash } from 'node:crypto'
import { createJiti } from 'jiti'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginUnicorn from 'eslint-plugin-unicorn'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import globals from 'globals'
import { includeIgnoreFile } from '@eslint/compat'
import pluginJs from '@eslint/js'
import splitAndSortImports from '@sngn/eslint-plugin-split-and-sort-imports'
import tseslint from 'typescript-eslint'
import unusedImports from 'eslint-plugin-unused-imports'

// The plugin of this repo, from its source in libs/eslint and not from npm: a change to a rule applies here at once,
// with no publish in between. The source is TypeScript that node cannot load by itself (its imports name no file
// extension), so jiti loads it: the loader that ESLint itself uses for a config file written in TypeScript.
const { bemojePlugin: bemojePluginSource } = await createJiti(import.meta.url).import('@bemoje/eslint')

// ESLint's cache (--cache) keeps the result of a file for as long as the file and the config stay the same, and of a
// plugin it compares only the name and the version. So the version given here is a hash of the plugin's source:
// after a change to a rule, no cached result counts any more.
const bemojePluginSrcDir = fileURLToPath(new URL('libs/eslint/src', import.meta.url))
const bemojePluginSrcHash = createHash('sha1')
for (const file of fs.readdirSync(bemojePluginSrcDir, { recursive: true }).sort()) {
  if (file.endsWith('.ts') && !file.endsWith('.test.ts')) {
    bemojePluginSrcHash.update(file).update(fs.readFileSync(`${bemojePluginSrcDir}/${file}`))
  }
}
const bemojePlugin = {
  ...bemojePluginSource,
  meta: { ...bemojePluginSource.meta, version: bemojePluginSrcHash.digest('hex') },
}

export default [
  // Everything git ignores is not linted either: node_modules, dist, temp and wip files, worktrees etc.
  includeIgnoreFile(fileURLToPath(new URL('.gitignore', import.meta.url))),
  includeIgnoreFile(fileURLToPath(new URL('.prettierignore', import.meta.url))),

  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,

  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { project: './tsconfig.json' }, //
    },

    plugins: {
      'split-and-sort-imports': splitAndSortImports,
      'unused-imports': unusedImports,
      'unicorn': eslintPluginUnicorn,
      'bemoje': bemojePlugin,
      // 'bemoje/split-imports': enforceSplitImports,
      // 'bemoje/no-blank-line-between-comment-and-declaration': enforceNoBlankLineBetweenCommentAndDeclaration,
    },

    rules: {
      // eslint-plugin-bemoje
      'bemoje/no-blank-line-between-comment-and-declaration': 'error',
      'bemoje/no-index-imports': 'error',
      'bemoje/split-imports': 'error',

      // manually enabled in: `.lintstagedrc.json`
      'arrow-body-style': ['error', 'as-needed'],

      // `yarn dk run` skips a test or a lint of a file when nothing the file imports changed, and it knows what a file
      // imports from the import graph of the repo, which sees an import() only when its argument is a string. An import
      // of a computed path would be a file that no task looks at again when it changes.
      'no-restricted-syntax': [
        'error',
        {
          selector: "ImportExpression[source.type!='Literal']",
          message:
            'import() takes a string literal here: the import graph that `dk run` decides from cannot follow a computed path. Where it has to be computed, say why in an eslint-disable comment.',
        },
      ],

      // split-and-sort-imports
      'split-and-sort-imports/sort-imports': 'error',

      // unused-imports
      'unused-imports/no-unused-imports': 'error',

      // unicorn
      'unicorn/template-indent': 'off',
      'unicorn/prefer-optional-catch-binding': 'off',
      'unicorn/no-array-for-each': 'off',
      'unicorn/no-array-method-this-argument': 'off',
      'unicorn/no-await-expression-member': 'off',
      'unicorn/no-null': 'off',
      'unicorn/no-static-only-class': 'off',
      'unicorn/prefer-string-slice': 'off',
      'unicorn/prevent-abbreviations': 'off',
      'unicorn/no-immediate-mutation': 'off',
      'unicorn/prefer-node-protocol': 'off',
      'unicorn/better-regex': 'off',

      // builit-in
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
    // The playground is not part of the import graph of `dk run`
    files: ['**/playground/src/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },

  {
    files: ['**/*.{js,mjs}'],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        project: false,
      },
    },
  },

  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': ['warn', { ignoreRestArgs: true }],
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 1000, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 200, skipBlankLines: true, skipComments: true }],
    },
  },

  {
    files: [
      '{apps,libs}/*/src/**/*.ts', //
      'scripts/**/*.ts',
    ],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'require-atomic-updates': 'error',
      'complexity': ['warn'],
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

      'unicorn/consistent-empty-array-spread': ['error'],
      'unicorn/custom-error-definition': ['off'],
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
    files: [
      '**/*.test.ts', //
      '**/playground/src/**/*.ts',
      '*.{js,mjs}',
      '{apps,libs}/*/*.{js,mjs}',
    ],
    rules: {
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unused-vars': 'off',

      'no-cond-assign': 'off',
      'no-control-regex': 'off',
      'no-var': 'off',
      'complexity': 'off',
      'max-classes-per-file': 'off',
      'max-depth': 'off',
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      'unicorn/prefer-optional-catch-binding': 'off',
      'unicorn/no-array-for-each': 'off',
      'unicorn/no-array-method-this-argument': 'off',
      'unicorn/no-await-expression-member': 'off',
      'unicorn/no-null': 'off',
      'unicorn/no-static-only-class': 'off',
      'unicorn/prefer-string-slice': 'off',
      'unicorn/prevent-abbreviations': 'off',
      'unicorn/consistent-empty-array-spread': 'off',
      'unicorn/better-regex': 'off',
      'unicorn/custom-error-definition': 'off',
      'unicorn/new-for-builtins': 'off',
      'unicorn/no-for-loop': 'off',
      'unicorn/no-hex-escape': 'off',
      'unicorn/no-immediate-mutation': 'off',
      'unicorn/no-instanceof-builtins': 'off',
      'unicorn/no-lonely-if': 'off',
      'unicorn/no-named-default': 'off',
      'unicorn/no-negated-condition': 'off',
      'unicorn/no-new-buffer': 'off',
      'unicorn/no-single-promise-in-promise-methods': 'off',
      'unicorn/no-typeof-undefined': 'off',
      'unicorn/no-unnecessary-array-flat-depth': 'off',
      'unicorn/no-unnecessary-array-splice-count': 'off',
      'unicorn/no-unnecessary-await': 'off',
      'unicorn/no-unnecessary-polyfills': 'off',
      'unicorn/no-unnecessary-slice-end': 'off',
      'unicorn/no-unreadable-array-destructuring': 'off',
      'unicorn/no-useless-collection-argument': 'off',
      'unicorn/no-useless-error-capture-stack-trace': 'off',
      'unicorn/no-useless-fallback-in-spread': 'off',
      'unicorn/no-useless-length-check': 'off',
      'unicorn/no-useless-promise-resolve-reject': 'off',
      'unicorn/no-useless-spread': 'off',
      'unicorn/no-useless-undefined': 'off',
      'unicorn/no-zero-fractions': 'off',
      'unicorn/number-literal-case': 'off',
      'unicorn/numeric-separators-style': 'off',
      'unicorn/prefer-array-find': 'off',
      'unicorn/prefer-array-flat': 'off',
      'unicorn/prefer-array-flat-map': 'off',
      'unicorn/prefer-array-index-of': 'off',
      'unicorn/prefer-array-some': 'off',
      'unicorn/prefer-bigint-literals': 'off',
      'unicorn/prefer-class-fields': 'off',
      'unicorn/prefer-export-from': 'off',
      'unicorn/prefer-global-this': 'off',
      'unicorn/prefer-includes': 'off',
      'unicorn/prefer-math-min-max': 'off',
      'unicorn/prefer-modern-math-apis': 'off',
      'unicorn/prefer-native-coercion-functions': 'off',
      'unicorn/prefer-node-protocol': 'off',
      'unicorn/prefer-object-from-entries': 'off',
      'unicorn/prefer-reflect-apply': 'off',
      'unicorn/prefer-set-has': 'off',
      'unicorn/prefer-set-size': 'off',
      'unicorn/prefer-string-replace-all': 'off',
      'unicorn/prefer-switch': 'off',
      'unicorn/prefer-ternary': 'off',
      'unicorn/prefer-type-error': 'off',
      'unicorn/require-array-join-separator': 'off',
      'unicorn/require-module-attributes': 'off',
      'unicorn/require-module-specifiers': 'off',
      'unicorn/string-content': 'off',
      'unicorn/switch-case-braces': 'off',
      'unicorn/template-indent': 'off',
      'unicorn/throw-new-error': 'off',
    },
  },
]
