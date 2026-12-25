import { DefaultMap } from 'mnemonist'
import { listRepoFiles } from '../src/repo/files/listRepoFiles'
import upath from 'upath'

const map = new DefaultMap<string, DefaultMap<string, number>>(() => {
  return new DefaultMap<string, number>(() => {
    return 0
  })
})

listRepoFiles({ isHeld: true }).map((file) => {
  file = upath.normalizeSafe(file)
  const extname = upath.extname(file)
  const dirname = upath.dirname(file)
  const dir = map.get(dirname)
  dir.set(extname, dir.get(extname) + 1)
})

const mapTable = [] as [string, string, number][]
map.forEach((sub, dir) => {
  sub.forEach((count, ext) => {
    // console.log(dir, ext, count)
    mapTable.push([dir, ext, count])
  })
})
mapTable.sort((a, b) => {
  // by fileext
  if (a[1] < b[1]) return -1
  if (a[1] > b[1]) return 1
  return 0
})
console.table(mapTable)
