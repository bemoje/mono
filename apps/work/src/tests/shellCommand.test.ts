import { checkRunAlone } from '../hooks/shellCommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onShellCommand } from '../hooks/shellCommand'
import { vi } from 'vitest'

describe(checkRunAlone.name, () => {
  it('should name eslint, tsc, vue-tsc, prettier and knip by their name or path, through npx, yarn exec, yarn dlx, yarn workspace, pnpm, node with its options', () => {
    const named: [string, string][] = [
      ['eslint .', 'eslint'],
      ['yarn eslint src', 'eslint'],
      ['npx tsc --noEmit', 'tsc'],
      ['./node_modules/.bin/prettier --check .', 'prettier'],
      ['node_modules\\.bin\\knip.cmd', 'knip'],
      ['yarn exec vue-tsc -b', 'vue-tsc'],
      ['yarn dlx knip', 'knip'],
      ['yarn workspace @bemoje/work eslint src', 'eslint'],
      ['pnpm exec prettier -w .', 'prettier'],
      ['node --import tsx ./node_modules/eslint/bin/eslint.js .', 'eslint'],
      ['node -r ts-node/register node_modules/typescript/bin/tsc', 'tsc'],
    ]
    for (const [command, check] of named) {
      expect(checkRunAlone(command), command).toBe(check)
    }
  })

  it('should name yarn dk run, yarn dk tasks of a check, yarn DK, the devkit entry run by node or yarn ts, and yarn fix-all', () => {
    const named: [string, string][] = [
      ['yarn dk run eslint', 'yarn dk run'],
      ['yarn DK run --fix', 'yarn dk run'],
      ['yarn dk tasks eslint', 'yarn dk tasks eslint'],
      ['yarn dk tasks --force typecheck', 'yarn dk tasks typecheck'],
      ['node apps/devkit/src/main.ts run', 'yarn dk run'],
      ['yarn ts apps/devkit/src/main.ts tasks knip', 'yarn dk tasks knip'],
      ['yarn fix-all', 'yarn fix-all'],
    ]
    for (const [command, check] of named) {
      expect(checkRunAlone(command), command).toBe(check)
    }
  })

  it('should name a check in any part of a compound command, a block or a subshell, and one a shell is given: bash -c, pwsh -Command, cmd /c', () => {
    const named: [string, string][] = [
      ['yarn test a.ts && eslint .', 'eslint'],
      ['echo x; prettier --check .', 'prettier'],
      ['echo x | knip', 'knip'],
      ['(cd apps && tsc)', 'tsc'],
      ['{ eslint .; }', 'eslint'],
      ['echo $(prettier --version)', 'prettier'],
      ['bash -c "yarn eslint ."', 'eslint'],
      ['bash -c "eslint ."', 'eslint'],
      ["pwsh -NoProfile -Command 'knip'", 'knip'],
      ['cmd /c "tsc -b"', 'tsc'],
    ]
    for (const [command, check] of named) {
      expect(checkRunAlone(command), command).toBe(check)
    }
  })

  it('should let through yarn test <filepath>, the gates piped to tee, --help, yarn dk run --plan, and a command or a text that only names a check', () => {
    const allowed = [
      'yarn test apps/work/src/tests/a.test.ts --force',
      'yarn dk tasks test src/a.test.ts',
      'set -o pipefail; yarn prepush 2>&1 | tee .work/x/gate-tests.log | tail -25',
      'yarn precommit',
      'yarn dk run --help',
      'yarn dk run --plan',
      'yarn dk tasks eslint --help',
      'echo "run eslint now"',
      'git commit -m "fix the eslint config"',
      'grep -rn eslint apps',
      "cat <<'EOF'\neslint .\nEOF",
      '',
    ]
    for (const command of allowed) {
      expect(checkRunAlone(command), command).toBeUndefined()
    }
  })
})

describe(onShellCommand.name, () => {
  const toolInputOf = (command: unknown) => {
    return { tool_input: { command } }
  }

  it('should refuse by the JSON of a PreToolUse deny, saying to run the gate, and print nothing for no check or no command', () => {
    const printed = onShellCommand(toolInputOf('yarn eslint .'))
    // The cast holds because a refusal prints this shape
    const output = (JSON.parse(printed) as { hookSpecificOutput: Record<string, string> }).hookSpecificOutput
    expect(output).toMatchObject({ hookEventName: 'PreToolUse', permissionDecision: 'deny' })
    expect(output.permissionDecisionReason).toContain('eslint is a check of the gate, not run by itself')
    expect(output.permissionDecisionReason).toContain('run the gate')
    expect(onShellCommand(toolInputOf('yarn test a.test.ts'))).toBe('')
    expect(onShellCommand(toolInputOf(undefined))).toBe('')
    expect(onShellCommand({})).toBe('')
    expect(onShellCommand('not an object')).toBe('')
  })

  it('should let the call through and say so on stderr when the check throws', () => {
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    try {
      const failing = {
        get tool_input(): never {
          throw new Error('boom')
        },
      }
      expect(onShellCommand(failing)).toBe('')
      expect(stderr).toHaveBeenCalledWith('The check of a shell command failed, so it runs: boom\n')
    } finally {
      stderr.mockRestore()
    }
  })
})
