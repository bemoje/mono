import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'

export async function libExportsAction({
  logger: log,
}: RunContextOf<DevkitCommands['report']['commands']['lib-exports']>) {
  log.log(
    Array.from(getLibsExports().entries())
      .map(([lib, exports]) => {
        return `${colors.magenta(lib)}: {\n${exports
          .map((exported) => {
            return `  ${exported.name}: ${colors.yellow.dim(`[${exported.kind}]`)}`
          })
          .join(',\n')}\n}`
      })
      .join('\n\n')
  )
}
