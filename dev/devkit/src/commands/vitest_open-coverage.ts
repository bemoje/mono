import { testCoverageOpen } from '../lib/test/testCoverageOpen'

/** Opens the coverage report of the last run with coverage. */
export async function vitestOpenCoverageAction(): Promise<void> {
  await testCoverageOpen()
}
