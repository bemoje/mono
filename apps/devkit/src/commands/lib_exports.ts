import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'
import { printReport } from '../lib/printReport'

export async function libExportsAction(ctx: RunContextOf<DevkitCommands['report']['commands']['lib-exports']>) {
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
  printReport(ctx, exportsByLib, (byLib) => {
    return Object.entries(byLib)
      .map(([lib, exports]) => {
        return `${colors.magenta(lib)}: {\n${exports
          .map(({ name, kind }) => {
            return `  ${name}: ${colors.yellow.dim(`[${kind}]`)}`
          })
          .join(',\n')}\n}`
      })
      .join('\n\n')
  })
}
