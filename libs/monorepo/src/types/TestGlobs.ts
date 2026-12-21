import type { ToolGlobs } from './ToolGlobs'

/** The test files, and the files that decide the result of every test: globs from the root. */
export interface TestGlobs extends ToolGlobs {
  config: string[]
}
