import type { Logger } from '@bemoje/node/createLogger'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'

export async function listImportsRecursivelyForAction(
  entryPoints: string[],
  _opts: unknown,
  { logger: log }: { logger: Logger }
) {
  const result = await getImportsRecursively(entryPoints)
  log.log(result)
}
