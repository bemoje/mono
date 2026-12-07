import type { Logger } from '@bemoje/node/Logger'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'

export async function listDepsForAction(
  entryPoints: string[],
  _opts: unknown,
  { logger: log }: { logger: Logger }
) {
  const result = await getImportsRecursively(entryPoints)
  log.log(result)
}
