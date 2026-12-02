import type { Logger } from '@bemoje/node/createLogger'
import fs from 'fs-extra'
import { glob } from 'glob'
import pathe from 'pathe'

/**
 * Replaces each em dash with a hyphen in the files of the repo. What is built or installed is left alone: dist,
 * .dist (the finished builds and the coverage report), .yarn and node_modules.
 *
 * @param cwd - The folder whose files are fixed. Defaults to the current working directory, the repo root.
 */
export async function fixDashCharsAction(
  _opts: unknown,
  { logger: log }: { logger: Logger },
  cwd: string = process.cwd()
) {
  const filepaths = await glob('**/*', {
    cwd,
    ignore: '**/{dist,.dist,.yarn,node_modules}/**',
    nodir: true,
    follow: false,
  })

  const regex = new RegExp(String.fromCharCode(8212), 'g')

  const promises = filepaths.map(async (filepath) => {
    const src = await fs.readFile(pathe.join(cwd, filepath), 'utf8')
    const res = src.replaceAll(regex, '-')
    if (src !== res) {
      await fs.writeFile(pathe.join(cwd, filepath), res, 'utf8')
      log.info(`Replaced bad dash char in ${filepath}`)
    }
  })

  await Promise.all(promises)
}
