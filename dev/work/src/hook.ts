import fs from 'node:fs'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

type HookHandler = (input: unknown, mainCheckout: string) => string | Promise<string>

// Each hook loads only what it runs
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
  'agent-told': async () => {
    return (await import('./hooks/agentTold')).onAgentTold
  },
  'agent-tool-call': async () => {
    return (await import('./hooks/agentToolCall')).onAgentToolCall
  },
  'agent-write': async () => {
    return (await import('./hooks/agentWrite')).onAgentWrite
  },
}

// The entry of every hook of Claude Code that this repo sets, by the name given
// to it, with the hook's input as JSON on stdin. A hook never fails its
// session, prompt or tool call: whatever goes wrong, it says so on stderr,
// prints nothing else and ends with exit code 0, so a hook that refuses a tool
// call lets it through on its own error.
async function runHook(name: string | undefined): Promise<void> {
  try {
    const load = name === undefined ? undefined : HANDLER_OF_HOOK[name]
    if (!load) {
      return
    }
    const handler = await load()
    const input: unknown = JSON.parse(fs.readFileSync(0, 'utf8'))
    process.stdout.write(await handler(input, await mainCheckoutOf(process.cwd())))
  } catch (error) {
    // The session, the prompt or the tool call goes on without the hook
    process.stderr.write(`The hook ${name} failed: ${toError(error).message}\n`)
  }
}

// A main checkout has a directory .git, a worktree a file of that name. Git is
// asked only for a worktree: its code takes long to load, and a tool call waits
// for some hooks.
async function mainCheckoutOf(directory: string): Promise<string> {
  const git = fs.statSync(path.join(directory, '.git'), { throwIfNoEntry: false })
  if (git?.isDirectory()) {
    return directory
  }
  const { findMainCheckout } = await import('./git/mainCheckout')
  return findMainCheckout(directory)
}

void runHook(process.argv[2])
