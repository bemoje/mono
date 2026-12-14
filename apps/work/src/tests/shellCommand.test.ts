import { checkRunAlone } from '../hooks/shellCommand'
import { describe } from 'vitest'
import { it } from 'vitest'
import { onShellCommand } from '../hooks/shellCommand'

describe(checkRunAlone.name, () => {
  it.todo(
    'should name eslint, tsc, vue-tsc, prettier and knip run by their name, their path or their bin with an extension'
  )
  it.todo('should name them through npx, yarn, yarn exec, yarn dlx, yarn workspace, pnpm, node with its options')
  it.todo(
    'should name yarn dk run, yarn dk tasks of a check, the devkit entry run by node or yarn ts, and yarn fix-all'
  )
  it.todo('should name a check in any part of a compound command: &&, ||, ;, a pipe, a subshell')
  it.todo('should let yarn test <filepath> and yarn dk tasks test through')
  it.todo('should let the gates through: yarn precommit, yarn prepush, yarn prepublish, piped to tee')
  it.todo('should let a text through: a quoted one of several words, a heredoc, a here-string of PowerShell')
  it.todo('should let through a command that only names a check: grep eslint, yarn add eslint-plugin-x')
})

describe(onShellCommand.name, () => {
  it.todo('should refuse by the JSON of a PreToolUse deny, saying to run the gate')
  it.todo('should print nothing for a command that runs no check, and for an input with no command')
  it.todo('should let the call through and say so on stderr when the check throws')
})
