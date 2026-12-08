import type { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import { runFile } from '@bemoje/run/runFile'
import { runProgram } from '@bemoje/run/runProgram'

export async function onCancel(prompt: AutocompleteMultiselectPrompt<string>) {
  if (prompt.userInput?.trim()) {
    const filepath = process.argv[1]
    const args = process.argv.slice(2)
    const options = {
      stdio: 'inherit',
      reject: false,
      env: { INITIAL_VALUES: prompt.selectedValues.join(',') },
    } as const
    let exitCode: number
    try {
      // A bin without an extension is a node script too
      const restarted = filepath.endsWith('.ts')
        ? runFile(filepath, args, options)
        : runProgram(process.execPath, [filepath, ...args], options)
      exitCode = (await restarted).exitCode ?? 1
    } catch {
      exitCode = 1
    }

    process.exitCode = process.exitCode || exitCode
    process.exit(process.exitCode)
  } else {
    process.exit(0)
  }
}
