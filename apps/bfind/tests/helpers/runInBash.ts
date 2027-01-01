import { runBashCommand } from '@bemoje/run/runBashCommand'

/** Runs the code in bash, on Windows that of Git, with the arguments as `"$@"`, and gives what it prints. */
export async function runInBash(
  code: string,
  args: readonly string[] = [],
  env: Readonly<Record<string, string>> = {}
): Promise<string> {
  const { stdout } = await runBashCommand(code, args, { env })
  return stdout
}
