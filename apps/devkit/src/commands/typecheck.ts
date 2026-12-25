import { typecheckRepo } from '../lib/tools/typecheckRepo'

/** `dk typecheck`: typechecks the repo, .vue files included. */
export async function typecheckAction(): Promise<void> {
  await typecheckRepo()
}
