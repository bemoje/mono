import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getLibsExports } from '../repo/exports/getLibsExports'
import { getLibsExportsTsDoc } from '../lib/readme/getLibsExportsTsDoc'
import { printReport } from '../lib/report/printReport'

type ByLib<Entry> = Record<string, Entry[]>

/**
 * `dk report lib-exports`: prints the exports of every lib, each with its kind, or with `--docs` with its TSDoc summary,
 * or `(no summary)`.
 */
export async function reportLibExportsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['lib-exports']>): Promise<void> {
  if (opts.docs) {
    printReport(logger, {
      data: summariesByLib(),
      isJson: opts.json,
      toText: renderByLib(({ name, summary }) => {
        return `${name}: ${summary ?? colors.dim('(no summary)')}`
      }),
    })
    return
  }
  printReport(logger, {
    data: kindsByLib(),
    isJson: opts.json,
    toText: renderByLib(({ name, kind }) => {
      return `${name}: ${colors.yellow.dim(`[${kind}]`)}`
    }),
  })
}

function kindsByLib(): ByLib<{ name: string; kind: string }> {
  return Object.fromEntries(
    [...getLibsExports()].map(([lib, exports]) => {
      return [
        lib,
        exports.map(({ name, kind }) => {
          return { name, kind }
        }),
      ]
    })
  )
}

function summariesByLib(): ByLib<{ name: string; summary: string | null }> {
  // No prototype: a lib can be named as a property of every object
  const byLib = Object.create(null) as ByLib<{ name: string; summary: string | null }>
  for (const { lib, name, summary } of getLibsExportsTsDoc()) {
    ;(byLib[lib] ??= []).push({ name, summary: summary ?? null })
  }
  return byLib
}

function renderByLib<Entry>(renderEntry: (entry: Entry) => string): (byLib: ByLib<Entry>) => string {
  return (byLib) => {
    return Object.entries(byLib)
      .map(([lib, entries]) => {
        return `${colors.magenta(lib)}: {\n${entries
          .map((entry) => {
            return `  ${renderEntry(entry)}`
          })
          .join(',\n')}\n}`
      })
      .join('\n\n')
  }
}
