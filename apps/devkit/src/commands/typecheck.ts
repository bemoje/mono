import { typecheck } from '@bemoje/monorepo/typecheck'

/** `dk typecheck`: typechecks the repo, .vue files included. */
export async function typecheckAction(): Promise<void> {
  await typecheck()
}
