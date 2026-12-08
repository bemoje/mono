import { FILE_LIST_FILEPATH } from '../../constants'
import fs from 'fs-extra'
import { gracefulProcessExit } from '../../util/gracefulProcessExit'

export async function loadIndexPaths(): Promise<string[]> {
  if (!fs.existsSync(FILE_LIST_FILEPATH)) {
    gracefulProcessExit('Index not found. Run `bfind index` to build the index.')
  }
  return (await fs.readJson(FILE_LIST_FILEPATH)) as string[]
}
