import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'

export async function depsForAction({
  args,
  logger: log,
}: RunContextOf<DevkitCommands['report']['commands']['deps-for']>) {
  const [entryPoints] = args
  const result = await getImportsRecursively(entryPoints)
  log.log(result)
}
