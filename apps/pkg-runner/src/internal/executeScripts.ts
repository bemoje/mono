import colors from 'ansi-colors'
import { confirm } from '@clack/prompts'
import { runProgram } from '@bemoje/run/runProgram'

export async function executeScripts(selections: string[], pkgManRun: string) {
  const formattedArgs = process.argv.slice(2).map((arg) => {
    return arg.startsWith('-') ? arg : `'${arg}'`
  })

  const confirmed =
    selections.length === 1 ||
    (await confirm({
      message: [
        selections.length > 1 ? `Run all of the below commands?` : `Run the below command?`,
        ...selections.map((selection) => {
          return ['    ', pkgManRun, colors.green(selection), ...formattedArgs].join(' ')
        }), //
      ].join('\n'),
      initialValue: true,
    }))

  if (confirmed === true) {
    for (const selection of selections) {
      console.log()
      console.log('>>', colors.magenta([pkgManRun, selection, ...formattedArgs].join(' ')))

      const spawnArgs = [...pkgManRun.split(' '), selection, ...process.argv.slice(2)]
        .map((arg) => {
          return arg.trim()
        })
        .filter(Boolean)
      const program = spawnArgs.shift()!

      // No shell: each argument given to pkg-runner reaches the script as it
      // is, also one with a space
      let exitCode: number
      try {
        exitCode = (await runProgram(program, spawnArgs, { stdio: 'inherit', reject: false })).exitCode ?? 1
      } catch (error) {
        console.error((error as Error).message)
        exitCode = 1
      }

      process.exitCode = process.exitCode || exitCode

      if (process.exitCode) {
        break
      }
    }
  }
}
