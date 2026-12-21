import { prettier } from '@bemoje/monorepo/prettier'

/** `dk prettier`: formats the repo with prettier, and lists the files it changed. */
export async function prettierAction(): Promise<void> {
  await prettier()
}
