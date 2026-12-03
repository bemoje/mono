import type { AutocompleteMultiselectPrompt } from '../lib/AutocompleteMultiselectPrompt'
import { runNode } from '@bemoje/node/runNode'
import { runTs } from '@bemoje/node/runTs'

export async function onCancel(prompt: AutocompleteMultiselectPrompt<string>) {
  if (prompt.userInput?.trim()) {
    const filepath = process.argv[1]
    const run = filepath.endsWith('.ts') ? runTs : runNode
    const exitCode = await run(filepath, process.argv.slice(2), {
      stdio: 'inherit',
      env: { INITIAL_VALUES: prompt.selectedValues.join(',') },
    }).then(
      (result) => result.exitCode,
      () => 1
    )

    process.exitCode = process.exitCode || exitCode
    process.exit(process.exitCode)
  } else {
    process.exit(0)
  }
}
