import { checkRunAlone } from '../hooks/shellCommand'
import { describe } from 'vitest'
import { it } from 'vitest'
import { onShellCommand } from '../hooks/shellCommand'

describe(checkRunAlone.name, () => {
  it.todo(
    'should name eslint, tsc, vue-tsc, prettier and knip by their name or path, through npx, yarn exec, yarn dlx, yarn workspace, pnpm, node with its options'
  )
  it.todo(
    'should name yarn dk run, yarn dk tasks of a check, yarn DK, the devkit entry run by node or yarn ts, and yarn fix-all'
  )
  it.todo(
    'should name a check in any part of a compound command, a block or a subshell, and one a shell is given: bash -c, pwsh -Command, cmd /c'
  )
  it.todo(
    'should let through yarn test <filepath>, the gates piped to tee, --help, yarn dk run --plan, and a command or a text that only names a check'
  )
})

describe(onShellCommand.name, () => {
  it.todo(
    'should refuse by the JSON of a PreToolUse deny, saying to run the gate, and print nothing for no check or no command'
  )
  it.todo('should let the call through and say so on stderr when the check throws')
})
