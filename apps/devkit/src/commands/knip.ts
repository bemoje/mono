import { knip } from '@bemoje/monorepo/knip'

/** `dk knip`: finds unused files, exports and dependencies with knip. */
export async function knipAction(): Promise<void> {
  await knip()
}
