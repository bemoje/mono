import type { BuildIndexStats } from './BuildIndexStats'
import { getIndexSize } from './getIndexSize'
import { round } from 'es-toolkit'

export async function printStats(t0: number, stats: BuildIndexStats, indexDirpath: string): Promise<void> {
  const { fileTypes, ...counts } = stats
  const entries = Object.entries(fileTypes).sort((a, b) => b[1] - a[1])
  const entriesTop = entries.splice(0, 10)
  entriesTop.push(['OTHER-TYPES', entries.reduce((acc, e) => acc + e[1], 0)])
  console.log({
    ...counts,
    indexSizeMB: await getIndexSize(indexDirpath),
    completedInSeconds: round((Date.now() - t0) / 1000),
    fileTypesTop10: Object.fromEntries(entriesTop),
  })
}
