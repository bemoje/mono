import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import colors from 'ansi-colors'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'

export async function libExportsAction(_opts: unknown, { logger: log }: { logger: ConsoleLike }) {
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
