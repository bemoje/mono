import { fixIndexTs } from './fix_index_ts'
import { runProgram } from '@bemoje/run/runProgram'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'

/**
 * Runs repo cleanup and quick fixes
 */
export async function cleanupAction(ctx: { logger: ConsoleLike }) {
  const logger = ctx.logger

  const removers = async () => {
    const files = (await runProgram('git', 'ls-files --cached --others --exclude-standard'.split(' '))).stdout
      .trim()
      .split('\n')

    await forEachAsync(files, async (filepath) => {
      try {
        const stat = await fs.stat(filepath)
        if (!stat.isFile()) {
          return
        }
        if (stat.size === 0) {
          await fs.remove(filepath)
          logger.log(filepath, '(deleted)')
          return
        }
        const bytes = await fs.readFile(filepath)
        const src = bytes.toString('utf8')
        // Not UTF-8 text: decoding it would change more than the dashes
        if (src.includes('\0') || !Buffer.from(src, 'utf8').equals(bytes)) {
          return
        }
        const res = src.replaceAll(String.fromCharCode(8212), '-')
        if (src !== res) {
          await fs.outputFile(filepath, res)
          logger.log(filepath, '(edited)')
        }
      } catch (_) {
        return
      }
    })
  }
  const index = async () => {
    await fixIndexTs({ isFix: true }, { logger })
  }

  await Promise.all([index(), removers()])
}
