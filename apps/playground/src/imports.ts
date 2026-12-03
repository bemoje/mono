import { DefaultMap } from 'mnemonist'
import { ExtMap } from '@bemoje/map'
import { MultiSet } from 'mnemonist'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { reduce } from 'iter-tools'
import { runProgramSync } from '@bemoje/node/runProgramSync'
import { tsExtractImports } from '@bemoje/tscode'

function parseNameFromImportStatement(line: string): string {
  return line
    .replace(/import /, '')
    .replace(/ from '.*$/, '')
    .replace('* as ', '')
    .replaceAll(/[{}]/g, '')
    .trim()
}

function isRelativeImport(line: string) {
  return / from '\./.test(line)
}
function isOtherRepoOwnPath(line: string) {
  return /from '@(dn|bmj|bemoje|rfmain|mono)\//.test(line)
}

const defaultImports = new DefaultMap<string, MultiSet<string>>(() => new MultiSet())

// const lines = globSync('{mono,tsmono,dn,ts}/{libs,apps,packages}/*/src/**/*.ts', {
//   cwd: 'C:/Users/bemoj/repos',
//   absolute: true,
// })
const lines = globSync('{libs,apps,packages}/*/src/**/*.ts')
  .filter((p) => !/[./\\](test|wip|old|examples?|benchmark|temp)[./\\]/.test(p))
  .flatMap((p) => {
    const code = fs.readFileSync(p, 'utf8')
    const imports = tsExtractImports(code)
    return imports
      .map((imp) =>
        imp.matchOneLine
          .replaceAll('"', "'")
          .replace(/;$/, '')
          .replaceAll(/\s{2,}/g, ' ')
      )
      .filter(
        (line) =>
          line.includes(' from ') &&
          !isRelativeImport(line) &&
          !isOtherRepoOwnPath(line) &&
          !line.includes("from 'lodash/") &&
          !line.includes("from 'mnemonist/")
      )
      .map((imp) =>
        imp
          .replace(/\* as /, '')
          .replaceAll(/ as \S+ /g, '')
          .replaceAll('type ', '')
          .replace("from 'ms'", "from 'enhanced-ms'")
          .replace("from '@commander-js/extra-typings'", "from 'commander'")
          .replace("from 'node:fs'", "from 'fs-extra'")
          .replace("from 'node:path'", "from 'upath'")
          .replace(/ fse from 'fs-extra'/, " fs from 'fs-extra'")
          .replace(" path from 'upath'", " upath from 'upath'")
          .replace(" ems from 'enhanced-ms'", " ms from 'enhanced-ms'")
          .replace(" child_process from 'child_process'", " cp from 'child_process'")
          .replace(" path from '@bemoje/path'", " mpath from '@bemoje/path'")
          .replaceAll(/\s{2,}/g, ' ')
      )
      .sort((a, b) => (b.includes('{') && !a.includes('{') ? -1 : b.includes('{') ? 1 : 0))
      .flatMap((line) => {
        const strImp = 'import '
        const [specifiers, modulePath] = line.replace(strImp, '').split(' from ')
        if (!line.includes('{')) {
          const name = parseNameFromImportStatement(line)
          const tempName = `__${modulePath.replaceAll(/["'/@]/g, '').replaceAll('-', '_')}`
          const tempLine = line.replace(name, tempName)
          defaultImports.get(tempLine).add(line)
          return [tempLine]
        }
        return specifiers
          .replace(/import /, '')
          .replaceAll(/[{}]/g, '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((specifier) => `${strImp}{ ${specifier} } from ${modulePath}`)
      })
  })
  .map((line) => {
    if (!defaultImports.has(line)) {
      return line
    }
    return Array.from(defaultImports.get(line).multiplicities()).sort((a, b) => b[1] - a[1])[0][0]
  })
  .concat(
    ...runProgramSync('yarn', ['devkit', 'imports', 'statements'], { throwOnFailure: true }).stdout.trim().split('\n')
  )

const counts = countUniques(lines)

const nameToStatementMap = new Map<string, string>()

counts.keysArray().forEach((line) => {
  const name = parseNameFromImportStatement(line)
  if (!nameToStatementMap.has(name)) {
    nameToStatementMap.set(name, line)
  }
})

const _result = Array.from(nameToStatementMap.values()).flat().reverse()
const defaults = _result.filter((line) => !line.includes('{'))
const named = _result.filter((line) => line.includes('{'))

const result = [...named, ...defaults]

result.forEach((p) => console.log(p))

// console.log([...nameToStatementMap.keys()])
console.log()

console.log('lines', lines.length)
console.log('nameToStatementMap', nameToStatementMap.size)
console.log('result', result.length)

/**
 * Count unique occurrences of values in an iterable, returning a sorted map by count descending.
 */
function countUniques<V>(arr: Iterable<V>) {
  return new ExtMap<V, number>(
    reduce(
      new MultiSet<V>(), //
      (acc, imp) => acc.add(imp),
      arr
    ).multiplicities()
  ).sortByValues((a, b) => b - a)
}
