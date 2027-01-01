import { SHELL_SETUPS } from '../../shell/shellSetups'
import type { Shell } from '../../shell/Shell'
import { confirm } from '@clack/prompts'
import { ensureDirectory } from '../../util/ensureDirectory'
import fs from 'node:fs'
import path from 'node:path'
import { profileOfShell } from './profileOfShell'
import { quoteForShell } from '../../shell/quoteForShell'

// What every profile line has
const INSTALLED_MARK = 'bfind shell'

// Windows PowerShell writes its files so
const UTF16_MARK = Buffer.from([0xff, 0xfe])

type Profile = { encoding: 'utf16le' | 'utf8'; text: string }

/**
 * Adds the line that loads the wrapper to the profile of the shell, after asking, unless `yes`: nothing else in the
 * file changes. Throws without a terminal to ask in.
 */
export async function installShellWrapper(
  shell: Shell,
  { profile, yes }: { profile?: string; yes?: boolean } = {}
): Promise<void> {
  const filepath = await filepathOf(shell, profile)
  const { profileLine, reload, source } = SHELL_SETUPS[shell]
  const current = readProfile(filepath)
  if (current.text.includes(INSTALLED_MARK)) {
    console.log(`${filepath} has a line with '${INSTALLED_MARK}' already. Nothing is changed.`)
    return
  }
  console.log(`This line is added to ${filepath}:\n\n${profileLine}\n`)
  if (yes || (await isConfirmed())) {
    appendLine(filepath, current, profileLine)
    const load = profile === undefined ? reload : `${source} ${quoteForShell(filepath, shell)}`
    console.log(`Added. A new terminal has it. One that is open loads it with: ${load}`)
  } else {
    console.log('Nothing is changed.')
  }
}

async function filepathOf(shell: Shell, profile: string | undefined): Promise<string> {
  return profile === undefined ? await profileOfShell(shell) : path.resolve(profile)
}

function readProfile(filepath: string): Profile {
  if (!fs.existsSync(filepath)) {
    return { encoding: 'utf8', text: '' }
  }
  const bytes = fs.readFileSync(filepath)
  const encoding = bytes.subarray(0, UTF16_MARK.length).equals(UTF16_MARK) ? 'utf16le' : 'utf8'
  const text = bytes.toString(encoding)
  if (text.includes('\0')) {
    throw new Error(
      `${filepath} is not in UTF-8 or UTF-16 LE: add the line by hand, as bfind shell --help shows it.`
    )
  }
  return { encoding, text }
}

// Only a yes: a prompt that is cancelled gives a symbol
async function isConfirmed(): Promise<boolean> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Nothing is changed: there is no terminal to ask in. Add it without asking with --yes.')
  }
  return (await confirm({ message: 'Add it?' })) === true
}

function appendLine(filepath: string, { encoding, text }: Profile, line: string): void {
  const lineBreak = !text || text.endsWith('\n') ? '' : '\n'
  ensureDirectory(path.dirname(filepath))
  fs.appendFileSync(filepath, `${lineBreak}${line}\n`, encoding)
}
