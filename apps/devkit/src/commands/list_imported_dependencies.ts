import type { Logger } from '@mono/cli'
import { MonoRepo } from '@mono/monorepo'

export async function listImportedDependenciesAction(_opts: object, { logger: log }: { logger: Logger }) {
  const repo = new MonoRepo()
  const res = repo.workspaces.map((ws) => [ws.name, { ...ws.importedDependenciesRecursive, node: [] }]) as [
    string,
    { node: string[]; internal: string[]; external: string[] },
  ][]

  new MonoRepo().workspaces.forEach((ws) => {
    const deps = Array.from(
      new Set(
        ws.tsFiles
          .filter((f) => f.isSourceFile)
          .map((f) => f.tsCode.imports.filter((i) => i.module.isBuiltin).map((i) => i.module.from))
          .flat(3)
      )
    )

    const r = res.find(([n]) => n === ws.name)?.[1]
    r?.node.push(...deps)
  })

  res.forEach(([v, c]) => log.info(`\n${v}:`, c))
}
