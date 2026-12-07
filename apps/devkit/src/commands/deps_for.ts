import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'

export async function depsForAction(
  entryPoints: string[],
  _opts: unknown,
  { logger: log }: { logger: ConsoleLike }
) {
  const result = await getImportsRecursively(entryPoints)
  log.log(result)
}
