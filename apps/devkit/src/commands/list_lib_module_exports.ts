import type { Logger } from '@bemoje/node/createLogger'
import colors from 'ansi-colors'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'

export async function listLibModuleExportsAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  log.log(
    Array.from(getLibsExports().entries())
      .map(
        ([lib, exports]) =>
          `${colors.magenta(lib)}: {\n${exports
            .map((exported) => `  ${exported.name}: ${colors.yellow.dim(`[${exported.kind}]`)}`)
            .join(',\n')}\n}`
      )
      .join('\n\n')
  )
}
