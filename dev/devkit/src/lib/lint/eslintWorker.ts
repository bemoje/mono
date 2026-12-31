// Runs in a worker thread that node loads without tsx: tsx loads some modules
// of eslint-plugin-unicorn twice, and its rules then fail. So only erasable
// TypeScript, and no import of the repo's files.
import { ESLint } from 'eslint'
import type { EslintReport } from './EslintReport'
import fs from 'node:fs'
import path from 'node:path'
import { workerData } from 'node:worker_threads'
import { parentPort } from 'node:worker_threads'

// The rules against a directive for a whole file, which could turn them off
const RULES_NO_COMMENT_TURNS_OFF = new Set([
  '@eslint-community/eslint-comments/no-use',
  '@typescript-eslint/ban-ts-comment',
  'bemoje/no-template-disable',
])

const { cwd, files } = workerData as { cwd: string; files: string[] }
// A file deleted since it was chosen is not linted, and so not stored as clean
const eslint = new ESLint({ cwd, fix: true, errorOnUnmatchedPattern: false })
const results = await eslint.lintFiles(files)
await ESLint.outputFixes(results)
// For no file at all it would lint every one
const withDirective = files.filter(holdsDirective)
if (withDirective.length > 0) {
  const again = new ESLint({
    cwd,
    allowInlineConfig: false,
    ruleFilter: ({ ruleId }) => {
      return RULES_NO_COMMENT_TURNS_OFF.has(ruleId)
    },
    errorOnUnmatchedPattern: false,
  })
  addMissingMessages(results, await again.lintFiles(withDirective))
}

const formatter = await eslint.loadFormatter('stylish')
const pathsOf = (filtered: readonly ESLint.LintResult[]) => {
  return filtered.map(({ filePath }) => {
    return path.relative(cwd, filePath).replaceAll('\\', '/')
  })
}
const report: EslintReport = {
  errors: await formatter.format(ofSeverity(results, 2)),
  warnings: await formatter.format(ofSeverity(results, 1)),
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

// Whether a comment of the file may turn a rule off: ESLint's name is in each
// that does
function holdsDirective(file: string): boolean {
  const filepath = path.join(cwd, file)
  return fs.existsSync(filepath) && fs.readFileSync(filepath, 'utf8').includes('eslint')
}

// Adds to the results what only the second run saw
function addMissingMessages(into: readonly ESLint.LintResult[], from: readonly ESLint.LintResult[]): void {
  const keyOf = ({ ruleId, line, column }: ESLint.LintResult['messages'][number]) => {
    return `${ruleId}:${line}:${column}`
  }
  const resultOf = new Map(
    into.map((result) => {
      return [result.filePath, result]
    })
  )
  for (const { filePath, messages } of from) {
    const result = resultOf.get(filePath)!
    const seen = new Set(result.messages.map(keyOf))
    for (const message of messages) {
      if (!seen.has(keyOf(message))) {
        result.messages.push(message)
        result[message.severity === 2 ? 'errorCount' : 'warningCount']++
      }
    }
  }
}

// The results with the messages of one severity alone, and the counts that the
// formatter sums up
function ofSeverity(all: readonly ESLint.LintResult[], severity: 1 | 2): ESLint.LintResult[] {
  return all.map((result) => {
    const messages = result.messages.filter((message) => {
      return message.severity === severity
    })
    const isError = severity === 2
    return {
      ...result,
      messages,
      errorCount: isError ? result.errorCount : 0,
      fatalErrorCount: isError ? result.fatalErrorCount : 0,
      fixableErrorCount: isError ? result.fixableErrorCount : 0,
      warningCount: isError ? 0 : result.warningCount,
      fixableWarningCount: isError ? 0 : result.fixableWarningCount,
    }
  })
}
