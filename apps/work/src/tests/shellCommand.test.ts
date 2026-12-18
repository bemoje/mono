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

  it('should name each check command of devkit or its alias as yarn dk <command>, run by yarn dk, node or yarn ts', () => {
    const named: [string, string][] = [
      ['missing-dependencies', 'msdp'],
      ['readme', 'rm'],
      ['eslint', 'l'],
      ['prettier', 'pte'],
      ['typecheck', 'tc'],
      ['knip', 'k'],
      ['platform-check', 'pfc'],
      ['todo-tests', 'tdt'],
      ['vitest prepublish', 't ppl'],
    ]
    const runners = [
      (command: string) => {
        return `yarn dk ${command}`
      },
      (command: string) => {
        return `yarn dk -D ${command}`
      },
      (command: string) => {
        return `node --import tsx apps/devkit/src/main.ts ${command}`
      },
      (command: string) => {
        return `yarn ts apps/devkit/src/main.ts ${command}`
      },
      (command: string) => {
        return `node apps\\devkit\\src\\main.ts ${command}`
      },
    ]
    for (const [name, alias] of named) {
      for (const runner of runners) {
        for (const command of [name, alias]) {
          expect(checkRunAlone(runner(command)), runner(command)).toBe(`yarn dk ${name}`)
        }
      }
    }
  })

  it('should name a check in any part of a compound command, a block or a subshell, and one a shell is given: bash -c, pwsh -Command, cmd /c', () => {
    const named: [string, string][] = [
      ['yarn dk vitest prepush && eslint .', 'eslint'],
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

  it('should name a check in the words of yarn dk run or r, also in a quoted word, single or double quoted', () => {
    const named: [string, string][] = [
      ['yarn dk run eslint', 'yarn dk eslint'],
      ['yarn dk r cleanup typecheck', 'yarn dk typecheck'],
      ["yarn dk run cleanup 'vitest prepublish'", 'yarn dk vitest prepublish'],
      ['yarn dk r cleanup "t ppl"', 'yarn dk vitest prepublish'],
      ['yarn dk run cleanup "knip" readme', 'yarn dk knip'],
      ['yarn ts apps/devkit/src/main.ts run cleanup prettier', 'yarn dk prettier'],
      ["echo x && yarn dk run 'vitest prepublish'", 'yarn dk vitest prepublish'],
    ]
    for (const [command, check] of named) {
      expect(checkRunAlone(command), command).toBe(check)
    }
  })

  it('should let through yarn dk run with no check in it, and with --help', () => {
    const allowed = [
      'yarn dk run cleanup',
      "yarn dk run cleanup 'vitest precommit' 'vitest prepush'",
      'yarn dk r cu "t pcm"',
      "yarn dk run 'vitest run apps/work/src/tests/a.test.ts'",
      'yarn dk run --help',
      'yarn dk r -h',
      'yarn dk run eslint --help',
      'yarn dk run',
    ]
    for (const command of allowed) {
      expect(checkRunAlone(command), command).toBeUndefined()
    }
  })

  it('should let through the gates piped to tee, --help, and a command or a text that only names a check', () => {
    const allowed = [
      'set -o pipefail; yarn prepush 2>&1 | tee .work/x/gate-tests.log | tail -25',
      'yarn precommit',
      'yarn dk eslint --help',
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

  it('should let through yarn dk vitest precommit, vitest prepush, start-work-app and vitest open-coverage, and a command of devkit that is no check', () => {
    const allowed = [
      'yarn dk vitest precommit',
      'yarn dk vitest prepush',
      'yarn dk t pcm',
      'yarn dk t pp',
      'yarn dk vitest run apps/work/src/tests/a.test.ts',
      'yarn dk start-work-app',
      'yarn dk vitest open-coverage',
      'yarn dk t oc',
      'yarn dk cleanup',
      'yarn dk report details',
      'yarn dk --help',
      'yarn dk readme --help',
      'yarn dk vitest prepublish -h',
      'yarn dk t ppl --help',
      'node --import tsx apps/devkit/src/main.ts config',
      'yarn dk',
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
    expect(onShellCommand(toolInputOf('yarn dk vitest prepush'))).toBe('')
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
