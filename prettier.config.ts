import type { Options } from 'prettier'

/**
 * Prettier's own `Config` takes any key beside its options (`[_: string]: unknown`, for the options of a plugin), so
 * a misspelt option would pass it. Its options without that key, so that a wrong name is an error as a wrong value is.
 */
type KnownOptions = { [K in keyof Options as string extends K ? never : K]: Options[K] }

/** Prettier's `Config`, of the options above. */
interface StrictConfig extends KnownOptions {
  overrides?: { files: string | string[]; excludeFiles?: string | string[]; options?: KnownOptions }[]
}

export default {
  quoteProps: 'consistent',
  singleQuote: true,
  trailingComma: 'es5',
  printWidth: 115,
  semi: false,
  arrowParens: 'always',
  endOfLine: 'lf',
  objectWrap: 'preserve',
  bracketSameLine: true,
  bracketSpacing: true,
  tabWidth: 2,
  useTabs: false,
  proseWrap: 'never',
  overrides: [
    { files: ['*.jsonc', '*.json'], options: { trailingComma: 'none', printWidth: 80 } },
    { files: ['*.md'], options: { proseWrap: 'never' } },
  ],
  plugins: ['prettier-plugin-powershell'],
} satisfies StrictConfig
