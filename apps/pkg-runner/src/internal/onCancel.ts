import type { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import { createSelectionEnv } from './createSelectionEnv'
import { runFile } from '@bemoje/run/runFile'
import { runProgram } from '@bemoje/run/runProgram'

export async function onCancel(prompt: AutocompleteMultiselectPrompt<string>): Promise<void> {
  if (prompt.userInput?.trim()) {
    const filepath = process.argv[1]
    const args = process.argv.slice(2)
    const options = {
      stdio: 'inherit',
      reject: false,
      env: createSelectionEnv(prompt.selectedValues),
    } as const
    let exitCode: number
    try {
      // A bin without an extension is a node script too
      const restarted = filepath.endsWith('.ts')
        ? runFile(filepath, args, options)
        : runProgram(process.execPath, [filepath, ...args], options)
      exitCode = (await restarted).exitCode ?? 1
    } catch (error) {
      console.error((error as Error).message)
      exitCode = 1
    }

    process.exitCode = process.exitCode || exitCode
    process.exit(process.exitCode)
  } else {
    process.exit(0)
  }
}
