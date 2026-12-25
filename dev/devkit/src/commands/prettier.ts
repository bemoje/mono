import { formatRepo } from '../lib/tools/formatRepo'

/** `dk prettier`: formats the repo with prettier, and lists the files it changed. */
export async function prettierAction(): Promise<void> {
  await formatRepo()
}
