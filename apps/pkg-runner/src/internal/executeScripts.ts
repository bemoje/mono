import colors from 'ansi-colors'
import { confirm } from '@clack/prompts'
import type { CommandLine } from './createCommandLine'
import { createCommandLine } from './createCommandLine'
import { formatCommandLine } from './formatCommandLine'
import type { PackageManager } from './PackageManager'
import { runProgram } from '@bemoje/run/runProgram'

export async function executeScripts(
  selections: readonly string[],
  packageManager: PackageManager
): Promise<void> {
  const scriptArgs = process.argv.slice(2)
  const commandLines = selections.map((selection) => {
    return createCommandLine(packageManager, selection, scriptArgs)
  })

  if (commandLines.length === 1 || (await confirmAll(commandLines))) {
    await runInOrder(commandLines)
  }
}

async function confirmAll(commandLines: readonly CommandLine[]): Promise<boolean> {
  const answer = await confirm({
    message: [
      `Run all of the below commands?`,
      ...commandLines.map((commandLine) => {
        return `     ${formatCommandLine(commandLine, colors.green)}`
      }),
    ].join('\n'),
    initialValue: true,
  })
  return answer === true
}

async function runInOrder(commandLines: readonly CommandLine[]) {
  for (const commandLine of commandLines) {
    console.log()
    console.log('>>', colors.magenta(formatCommandLine(commandLine)))

    const exitCode = await runForExitCode(commandLine)
    process.exitCode = process.exitCode || exitCode

    if (process.exitCode) {
      break
    }
  }
}

// No shell: each argument given to pkg-runner reaches the script as it is, also
// an empty one and one with a space
async function runForExitCode({ program, args }: CommandLine): Promise<number> {
  try {
    return (await runProgram(program, args, { stdio: 'inherit', reject: false })).exitCode ?? 1
  } catch (error) {
    console.error((error as Error).message)
    return 1
  }
}
