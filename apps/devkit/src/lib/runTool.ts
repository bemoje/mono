import type { ChildResult } from '@bemoje/monorepo/runChild'
import type { RunChildOptions } from '@bemoje/monorepo/runChild'
import { TOOLS } from '../tools'
import type { Tool } from '../tools'
import type { ToolName } from '../tools'
import { findPackageBin } from '@bemoje/monorepo/findPackageBin'
import { mergeToolArgs } from '@bemoje/monorepo/mergeToolArgs'
import { runChild } from '@bemoje/monorepo/runChild'

/**
 * The command line that runs a tool of the repo with the words given: node, the bin file of the tool's package as it
 * is installed in the repo (not a .cmd file, and not through yarn), its defaults and the words.
 */
export function getToolCommandLine(name: ToolName, words: string[], root: string = process.cwd()): string[] {
  const tool: Tool = TOOLS[name]
  const bin = tool.package ? [findPackageBin(tool.package, tool.bin, root)] : []
  return [process.execPath, ...bin, ...mergeToolArgs(tool.defaults, words, tool)]
}

/**
 * Runs a tool of the repo in the current working directory (the repo root) and resolves with its exit code and what it
 * wrote. By default its output goes to the terminal and Ctrl+C to it.
 *
 * @param options.env - Variables to set for the tool, besides those of this process.
 */
export async function runTool(
  name: ToolName,
  words: string[],
  options: RunChildOptions = { stdio: 'inherit' }
): Promise<ChildResult> {
  const [command, ...args] = getToolCommandLine(name, words)
  return await runChild(command, args, { ...options, env: { ...process.env, ...options.env } })
}

/** `devkit <tool> [words...]`: runs the tool, and devkit exits with its exit code. */
export async function runToolAction(name: ToolName, words: string[]): Promise<void> {
  process.exitCode = (await runTool(name, words)).exitCode
}
