/**
 * The entry of every hook of Claude Code this repository sets (`.claude/settings.json`): `node --import tsx
 * apps/work/src/hook.ts <name>`, the hook's input as JSON on stdin. A hook never fails its session, prompt or tool
 * call: whatever goes wrong, it prints nothing and ends with exit code 0. Each name loads only what it runs.
 */
import fs from 'node:fs'
import { mainCheckout } from './git/runGit'

type HookHandler = (input: unknown, main: string) => string

const HANDLER_OF_HOOK: Readonly<Record<string, () => Promise<HookHandler>>> = {
  'session-start': async () => {
    return (await import('./hooks/sessionStart')).sessionStart
  },
  'user-prompt-submit': async () => {
    return (await import('./hooks/userPromptSubmit')).userPromptSubmit
  },
  'agent-dispatched': async () => {
    return (await import('./hooks/agentHooks')).agentDispatched
  },
  'agent-joined': async () => {
    return (await import('./hooks/agentHooks')).agentJoined
  },
  'agent-reported': async () => {
    return (await import('./hooks/agentHooks')).agentReported
  },
  'agent-started': async () => {
    return (await import('./hooks/agentHooks')).agentStarted
  },
  'agent-tool-call': async () => {
    return (await import('./hooks/agentToolCall')).agentToolCall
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
    process.stdout.write(handler(input, mainCheckout(process.cwd())))
  } catch {
    // Nothing printed: the session, the prompt or the tool call goes on without the hook
  }
}

void runHook(process.argv[2])
