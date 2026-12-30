// Runs in a worker thread that node loads without tsx, as the worker that
// lints does: only erasable TypeScript, and no import of the repo's files.
import { ESLint } from 'eslint'
import type { LintTimes } from './LintTimes'
import { parentPort } from 'node:worker_threads'
import { workerData } from 'node:worker_threads'

const { cwd, files } = workerData as { cwd: string; files: string[] }
const eslint = new ESLint({ cwd, cache: false, stats: true, errorOnUnmatchedPattern: false })
const results = await eslint.lintFiles(files)
const times: LintTimes = { files: results.length, parse: 0, rules: {} }
for (const { stats } of results) {
  for (const pass of stats?.times.passes ?? []) {
    times.parse += pass.parse?.total ?? 0
    for (const [rule, { total }] of Object.entries(pass.rules ?? {})) {
      times.rules[rule] = (times.rules[rule] ?? 0) + total
    }
  }
}
parentPort?.postMessage(times)
