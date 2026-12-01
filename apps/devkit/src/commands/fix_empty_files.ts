import type { Logger } from '@bemoje/node'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'

export async function fixEmptyFilesAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  const empty = getEmptyWorkspaceFiles()
  for (const file of empty) {
    log.info('Deleting empty file:', file)
    await fs.remove(file)
  }
}
