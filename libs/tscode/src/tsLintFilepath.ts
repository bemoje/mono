import { runProgramSync } from '@bemoje/node/runProgramSync'

/**
 * Runs ESLint with auto-fix on a TypeScript file, suppressing any errors.
 * This function attempts to automatically fix linting issues in the specified file
 * using ESLint's auto-fix capability. Any errors during execution are silently ignored.
 * The path reaches ESLint as one argument, also one with spaces.
 * @param filepath - The path to the TypeScript file to lint and fix
 * @example
 * ```typescript
 * tsLintFilepath('./src/myFile.ts')
 * // Runs: yarn run eslint --fix ./src/myFile.ts
 * ```
 * @deprecated to be removed in v4.0.0
 */
export function tsLintFilepath(filepath: string) {
  try {
    runProgramSync('yarn', ['run', 'eslint', '--fix', filepath], { stdio: 'ignore' })
  } catch (_) {
    //
  }
}
