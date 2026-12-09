import type { BuildIndexStats } from './BuildIndexStats'
import { FILE_LIST_FILENAME } from '../../constants'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'fs-extra'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'

export async function printStats(t0: number, stats: BuildIndexStats, indexDirpath: string): Promise<void> {
  const { fileTypes, ...counts } = stats
  const entries = Object.entries(fileTypes).sort((a, b) => b[1] - a[1])
  const entriesTop = entries.splice(0, 10)
  entriesTop.push(['OTHER-TYPES', entries.reduce((acc, e) => acc + e[1], 0)])
  console.log({
    ...counts,
    indexSizeMB: round(bytesToMegabytes((await fs.stat(upath.join(indexDirpath, FILE_LIST_FILENAME))).size), 1),
    completedInSeconds: round((Date.now() - t0) / 1000),
    fileTypesTop10: Object.fromEntries(entriesTop),
  })
}
