/**
 * The entry of every hook of Claude Code this repository sets (`.claude/settings.json`): `node --import tsx
 * apps/work/src/hook.ts <name>`, the hook's input as JSON on stdin. A hook never fails its session, prompt or tool
 * call: whatever goes wrong, it says so on stderr, prints nothing else and ends with exit code 0, so a hook that
 * refuses a tool call lets it through on its own error. Each name loads only what it runs.
 */
import fs from 'node:fs'
import { findMainCheckout } from './git/mainCheckout'
import { toError } from '@bemoje/object/toError'

type HookHandler = (input: unknown, mainCheckout: string) => string

const HANDLER_OF_HOOK: Readonly<Record<string, () => Promise<HookHandler>>> = {
  'session-start': async () => {
    return (await import('./hooks/sessionStart')).onSessionStart
  },
  'user-prompt-submit': async () => {
    return (await import('./hooks/userPromptSubmit')).onUserPromptSubmit
  },
  'agent-dispatched': async () => {
    return (await import('./hooks/agentHooks')).onAgentDispatched
  },
  'agent-joined': async () => {
    return (await import('./hooks/agentHooks')).onAgentJoined
  },
  'agent-reported': async () => {
    return (await import('./hooks/agentHooks')).onAgentReported
  },
  'agent-started': async () => {
    return (await import('./hooks/agentHooks')).onAgentStarted
  },
  'shell-command': async () => {
    return (await import('./hooks/shellCommand')).onShellCommand
  },
  'agent-tool-call': async () => {
    return (await import('./hooks/agentToolCall')).onAgentToolCall
  },
}

async function runHook(name: string | undefined): Promise<void> {
  try {
    const load = name === undefined ? undefined : HANDLER_OF_HOOK[name]
    if (!load) {
      return
    }
    const handler = await load()
    const input: unknown = JSON.parse(fs.readFileSync(0, 'utf8'))
    process.stdout.write(handler(input, findMainCheckout(process.cwd())))
  } catch (error) {
    // The session, the prompt or the tool call goes on without the hook
    process.stderr.write(`The hook ${name} failed: ${toError(error).message}\n`)
  }
}

void runHook(process.argv[2])
