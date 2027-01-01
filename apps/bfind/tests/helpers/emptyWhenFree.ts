import fs from 'node:fs'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/** Empties a temp directory, made when it is not there, waiting while another process holds something of it. */
export async function emptyWhenFree(dirpath: string): Promise<void> {
  await removeWhenFree(dirpath)
  fs.mkdirSync(dirpath, { recursive: true })
}
