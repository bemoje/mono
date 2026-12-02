import { camelCase } from 'es-toolkit'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { strRepeat } from '@bemoje/string/strRepeat'

// Where each import is loaded from, as a path from the repo root
const repoRoot = path.resolve(import.meta.dirname, '../../..')
const loadedFrom = (specifier: string) =>
  path.relative(repoRoot, fileURLToPath(import.meta.resolve(specifier))).replaceAll('\\', '/')

console.log(strRepeat('=', 40))
console.log(camelCase('a sample of the wip folder'))
console.log('@bemoje/string/strRepeat:', loadedFrom('@bemoje/string/strRepeat'))
console.log('es-toolkit:              ', loadedFrom('es-toolkit'))
console.log(strRepeat('=', 40))
