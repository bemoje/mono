import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'
import { printReport } from '../lib/report/printReport'

/** `dk report lib-exports`: prints the exports of every lib, each with its kind (`getLibsExports`). */
export async function reportLibExportsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['lib-exports']>): Promise<void> {
  const exportsByLib = Object.fromEntries(
    [...getLibsExports()].map(([lib, exports]) => {
      return [
        lib,
        exports.map(({ name, kind }) => {
          return { name, kind }
        }),
      ]
    })
  )
  printReport(logger, {
    data: exportsByLib,
    isJson: opts.json,
    toText: (byLib) => {
      return Object.entries(byLib)
        .map(([lib, exports]) => {
          return `${colors.magenta(lib)}: {\n${exports
            .map(({ name, kind }) => {
              return `  ${name}: ${colors.yellow.dim(`[${kind}]`)}`
            })
            .join(',\n')}\n}`
        })
        .join('\n\n')
    },
  })
}
