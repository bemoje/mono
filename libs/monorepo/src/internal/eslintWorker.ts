// Runs in a worker thread that node loads without tsx (`lintFilesWithEslint`): tsx loads some modules of
// eslint-plugin-unicorn twice, and its rules then fail. So only erasable TypeScript, and no import of the repo's files.
import { ESLint } from 'eslint'
import type { EslintReport } from '../types/EslintReport'
import path from 'node:path'
import { workerData } from 'node:worker_threads'
import { parentPort } from 'node:worker_threads'

const { cwd, files } = workerData as { cwd: string; files: string[] }
// A file deleted since it was chosen is not linted, and so not stored as clean
const eslint = new ESLint({ cwd, fix: true, errorOnUnmatchedPattern: false })
const results = await eslint.lintFiles(files)
await ESLint.outputFixes(results)
const formatter = await eslint.loadFormatter('stylish')
const pathsOf = (filtered: ESLint.LintResult[]) => {
  return filtered.map(({ filePath }) => {
    return path.relative(cwd, filePath).replaceAll('\\', '/')
  })
}
const report: EslintReport = {
  output: await formatter.format(results),
  errorCount: results.reduce((sum, { errorCount }) => {
    return sum + errorCount
  }, 0),
  clean: pathsOf(
    results.filter(({ messages }) => {
      return !messages.length
    })
  ),
  fixed: pathsOf(
    results.filter(({ output }) => {
      return output !== undefined
    })
  ),
}
parentPort?.postMessage(report)
