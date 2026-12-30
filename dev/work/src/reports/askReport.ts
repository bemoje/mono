import type { RunDevkit } from './runDevkit'
import type { SiteAskedReport } from '../server/siteReports'
import { parseTagQuery } from '@bemoje/tags/parseTagQuery'
import fs from 'node:fs'
import path from 'node:path'
import { requireReport } from './requireReport'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { toAskedReportRows } from '@bemoje/devkit/src/lib/report/toAskedReportRows'

const INPUT_MAX_LENGTH = 1000
// The page waits no longer for its answer
const GIVEN_UP_AFTER_MS = secondsToMs(60)
const CONTROL_CHARACTERS = /\p{Cc}/u
const DRIVE_LETTER = /^[a-z]:/i

type AskedInput = { readonly name: string; readonly input: string }

/**
 * Runs an asked report of the checkout with the reader's input, which devkit is given after `--`, so none of it is
 * an option.
 *
 * @throws If the report is no asked one, the input is refused, or the run fails, with what it said.
 */
export async function askReport(
  checkout: string,
  asked: AskedInput,
  runDevkit: RunDevkit
): Promise<SiteAskedReport> {
  const words = wordsOfInput(checkout, asked)
  const run = await runDevkit(['report', asked.name, '--json', '--', ...words], {
    giveUpAfterMs: GIVEN_UP_AFTER_MS,
  })
  if (run.isFailed) {
    throw new Error(run.stderr)
  }
  const rows = toAskedReportRows(asked.name, JSON.parse(run.stdout))
  return { rows, ...(run.stderr ? { warning: run.stderr } : {}) }
}

// The arguments the input is handed on as. Throws when the report takes none,
// or the input is refused
function wordsOfInput(checkout: string, { name, input }: AskedInput): string[] {
  const report = requireReport(name)
  if (report.kind !== 'asked') {
    throw new Error(`${name} takes no input`)
  }
  const typed = input.trim()
  if (!typed || typed.length > INPUT_MAX_LENGTH) {
    throw new Error(`the input is empty, or longer than ${INPUT_MAX_LENGTH} characters`)
  }
  return report.input === 'file' ? [requireFileInRepo(checkout, typed)] : requireTagQuery(typed)
}

// The file as a path from the root, as the system names it: devkit knows a file
// by no other spelling. Throws when there is none such inside the checkout
function requireFileInRepo(checkout: string, file: string): string {
  const isAbsolute = path.posix.isAbsolute(file) || path.win32.isAbsolute(file) || DRIVE_LETTER.test(file)
  if (isAbsolute || CONTROL_CHARACTERS.test(file)) {
    throw new Error(`${JSON.stringify(file)} is not a path from the root of the repo`)
  }
  return path.relative(fs.realpathSync.native(checkout), realFileInRepo(checkout, file)).replaceAll('\\', '/')
}

// Why it is refused is said without the machine's own paths
function realFileInRepo(checkout: string, file: string): string {
  const refusal = `${JSON.stringify(file)} is not a file inside the repo`
  try {
    const real = fs.realpathSync.native(resolveWritable(checkout, file))
    if (fs.statSync(real).isFile()) {
      return real
    }
  } catch (error) {
    throw new Error(refusal, { cause: error })
  }
  throw new Error(refusal)
}

// The words of the query, each an argument of its own. Throws when
// `@bemoje/tags` cannot read one
function requireTagQuery(query: string): string[] {
  const words = query.split(/\s+/)
  if (parseTagQuery(words).problems.length || CONTROL_CHARACTERS.test(words.join(''))) {
    throw new Error(`the tag query cannot be read: ${JSON.stringify(query)} has a part that names no tag`)
  }
  return words
}
