import { testCoverageOpen } from '@bemoje/monorepo/testCoverageOpen'

/** `dk vitest open-coverage`: opens the coverage report of the last run with coverage. */
export async function vitestOpenCoverageAction(): Promise<void> {
  await testCoverageOpen()
}
