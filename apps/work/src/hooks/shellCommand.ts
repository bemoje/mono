/**
 * The `PreToolUse` hook on `Bash` and `PowerShell`: refuses a check of the gate run by itself (ESLint, the typecheck,
 * Prettier, knip, or a check command of `yarn dk`), started in any of the usual ways: by its name, its path, a
 * runner (`npx`, `yarn exec`, `node <path>`), a shell (`bash -c`, `pwsh -c`, `cmd /c`), in any part of a compound
 * command, and `yarn dk run <command>...` that has one of them in it, also in a quoted word (`'vitest prepublish'`).
 * `yarn dk vitest precommit`, `yarn dk vitest prepush` and `--help` are let through, and so is a text: a quoted one
 * of several words, a heredoc, a here-string of PowerShell.
 */
import { denyOutput } from './hookOutput'
import { isObject } from '@bemoje/is/isObject'
import { toError } from '@bemoje/object/toError'

/** The programs of the gate's checks, by the name of their `bin`. */
const CHECK_PROGRAMS: ReadonlySet<string> = new Set(['eslint', 'tsc', 'vue-tsc', 'prettier', 'knip'])
/** The commands of devkit that are a check of the gate, by each name and alias, with the name that is said. */
export const DEVKIT_CHECKS: ReadonlyMap<string, string> = new Map([
  ['missing-dependencies', 'missing-dependencies'],
  ['msdp', 'missing-dependencies'],
  ['readme', 'readme'],
  ['rm', 'readme'],
  ['eslint', 'eslint'],
  ['l', 'eslint'],
  ['prettier', 'prettier'],
  ['pte', 'prettier'],
  ['typecheck', 'typecheck'],
  ['tc', 'typecheck'],
  ['knip', 'knip'],
  ['k', 'knip'],
  ['platform-check', 'platform-check'],
  ['pfc', 'platform-check'],
  ['todo-tests', 'todo-tests'],
  ['tdt', 'todo-tests'],
])
/** The command `vitest` of devkit, by its name and alias, and its subcommand that is a check, by its name and alias. */
const DEVKIT_VITEST: ReadonlySet<string> = new Set(['vitest', 't'])
const DEVKIT_VITEST_CHECKS: ReadonlySet<string> = new Set(['prepublish', 'ppl'])
/** The command `run` of devkit, by its name and alias: it runs the commands that are its words. */
const DEVKIT_RUN: ReadonlySet<string> = new Set(['run', 'r'])
/** Stands for the space inside a quoted word, so that the word stays one through the split into words. */
const QUOTED_SPACE = '\u0000'
/** What starts a program named next, a shell among them: its words are passed over. */
const RUNNERS: ReadonlySet<string> = new Set([
  'npx',
  'pnpx',
  'bunx',
  'yarn',
  'pnpm',
  'npm',
  'exec',
  'run',
  'dlx',
  'x',
  'bash',
  'sh',
  'zsh',
  'pwsh',
  'powershell',
  'cmd',
])
/** What runs a script whose path is next, after its own options. */
const SCRIPT_RUNNERS: ReadonlySet<string> = new Set(['node', 'tsx', 'ts'])
/** The options of node that take the next word as their value. */
const NODE_OPTIONS_WITH_VALUE: ReadonlySet<string> = new Set([
  '--import',
  '--require',
  '-r',
  '--loader',
  '--env-file',
])
const DEVKIT_ENTRY = 'apps/devkit/src/main.ts'
/** devkit by the script of the root. */
const DEVKIT_SCRIPT = 'dk'
/** The options of devkit that run nothing: they say what would run. */
const OPTIONS_THAT_RUN_NOTHING: ReadonlySet<string> = new Set(['--help', '-h'])
const PARTS_PATTERN = /&&|\|\||[;|\n(){}`]|\$\(/
/** A text a shell is given to run: `bash -c "..."`, `pwsh -NoProfile -Command '...'`, `cmd /c "..."`. */
const SHELL_TEXT_PATTERN =
  /\b(?:bash|sh|zsh|pwsh|powershell|cmd)(?:\.exe)?\s+(?:-\S+\s+)*?(?:-c|-command|\/c|\/k)\s+(["'])((?:(?!\1)[^\\]|\\.)*)\1/gi
/** The switch of `cmd` that runs the text after it. */
const CMD_SWITCH_PATTERN = /^\/[ck]$/i
const HEREDOC_PATTERN = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2[ \t]*(?=\n|$)/g
const HERE_STRING_PATTERN = /@(['"])\r?\n[\s\S]*?\n\1@/g
const QUOTED_PATTERN = /(["'])((?:(?!\1)[^\\]|\\.)*)\1/g
/** What a quoted word may hold to be kept: a path, a name, words of a command with a space between them. */
const PLAIN_WORDS_PATTERN = /^[\w./\\:@ -]*$/
const RUN_THE_GATE =
  'run the gate, yarn precommit (yarn prepush in the tests subtask); yarn vitest run <filepath> --reporter=agent runs one test file'

/** What the hook prints for a shell tool call: a refusal of a check run by itself, or nothing. It fails open. */
export function onShellCommand(input: unknown): string {
  try {
    const toolInput = isObject(input) ? input.tool_input : undefined
    const command = isObject(toolInput) && typeof toolInput.command === 'string' ? toolInput.command : ''
    const check = checkRunAlone(command)
    return check ? denyOutput(`${check} is a check of the gate, not run by itself: ${RUN_THE_GATE}`) : ''
  } catch (error) {
    process.stderr.write(`The check of a shell command failed, so it runs: ${toError(error).message}\n`)
    return ''
  }
}

/** The check of the gate a shell command runs by itself, by name; none when it runs none. */
export function checkRunAlone(command: string): string | undefined {
  for (const match of command.matchAll(SHELL_TEXT_PATTERN)) {
    const check = checkRunAlone(match[2] ?? '')
    if (check) {
      return check
    }
  }
  for (const part of withoutTexts(command).split(PARTS_PATTERN)) {
    const check = checkOfWords(wordsOf(part))
    if (check) {
      return check
    }
  }
  return undefined
}

/** The command with each text that is no word made `_`, and the quotes of a word taken off, its spaces kept as one. */
function withoutTexts(command: string): string {
  return command
    .replaceAll(HEREDOC_PATTERN, '_')
    .replaceAll(HERE_STRING_PATTERN, '_')
    .replaceAll(QUOTED_PATTERN, (_quoted, _quote, inner: string) => {
      return PLAIN_WORDS_PATTERN.test(inner) ? inner.replaceAll(' ', QUOTED_SPACE) : '_'
    })
}

/** The words of one simple command, with no `&` of PowerShell and no setting of a variable. */
function wordsOf(part: string): string[] {
  const words = part.trim().split(/\s+/).filter(Boolean)
  const start = words.findIndex((word) => {
    return word !== '&' && word !== 'env' && !/^\w+=/.test(word)
  })
  return start === -1 ? [] : words.slice(start)
}

/** The check the words of a simple command run, once the runners in front of the program are passed over. */
function checkOfWords(words: readonly string[]): string | undefined {
  const at = programIndex(words)
  const program = words[at]
  if (program === undefined) {
    return undefined
  }
  const name = programName(program)
  if (CHECK_PROGRAMS.has(name)) {
    return name
  }
  const isDevkit = name === DEVKIT_SCRIPT || program.replaceAll('\\', '/').endsWith(DEVKIT_ENTRY)
  return isDevkit ? devkitCheck(words.slice(at + 1)) : undefined
}

/** Where the program is among the words: after the runners, a workspace's name and the options of a runner. */
function programIndex(words: readonly string[]): number {
  let at = 0
  while (at < words.length) {
    const word = words[at] ?? ''
    if (word === 'workspace') {
      at += 2
    } else if (SCRIPT_RUNNERS.has(word)) {
      at = afterNodeOptions(words, at + 1)
    } else if (RUNNERS.has(programName(word).toLowerCase()) || (at > 0 && isOption(word))) {
      at++
    } else {
      return at
    }
  }
  return at
}

function isOption(word: string): boolean {
  return word.startsWith('-') || CMD_SWITCH_PATTERN.test(word)
}

/** The index of the first word after the options of node that begin at `start`. */
function afterNodeOptions(words: readonly string[], start: number): number {
  let at = start
  while (words[at]?.startsWith('-')) {
    at += NODE_OPTIONS_WITH_VALUE.has(words[at] ?? '') ? 2 : 1
  }
  return at
}

/** A program's name: the last part of its path, with no extension of a script or of Windows. */
function programName(program: string): string {
  const last = program.split(/[\\/]/).at(-1) ?? ''
  return last.replace(/\.(?:c?js|mjs|cmd|ps1|exe)$/i, '')
}

/** The check `dk <words>` runs by itself, as `yarn dk <command>`: any check command; none that only says. */
function devkitCheck(words: readonly string[]): string | undefined {
  if (
    words.some((word) => {
      return OPTIONS_THAT_RUN_NOTHING.has(word)
    })
  ) {
    return undefined
  }
  const [command, subcommand] = words.filter((word) => {
    return !word.startsWith('-')
  })
  if (command !== undefined && DEVKIT_RUN.has(command)) {
    return checkOfRun(words.slice(words.indexOf(command) + 1))
  }
  if (command !== undefined && DEVKIT_VITEST.has(command)) {
    return subcommand !== undefined && DEVKIT_VITEST_CHECKS.has(subcommand)
      ? 'yarn dk vitest prepublish'
      : undefined
  }
  const check = command === undefined ? undefined : DEVKIT_CHECKS.get(command)
  return check === undefined ? undefined : `yarn dk ${check}`
}

/** The first check among the commands of `dk run`, each a word that may hold several: `'vitest prepublish'`. */
function checkOfRun(words: readonly string[]): string | undefined {
  for (const word of words) {
    const check = devkitCheck(word.split(QUOTED_SPACE))
    if (check) {
      return check
    }
  }
  return undefined
}
