import repo from '../../../../../repo.config.ts'

const NODE_MODULES = `${repo.root.nodeModules}/`

/**
 * Cuts the path of a file of an installed package at its last node_modules directory: what comes before that directory, the
 * directory the package is installed for ('' or ending in a slash), and the path of the file in it, which starts with the
 * package's name: `'a/node_modules/upath/index.js'` gives `'a/'` and `'upath/index.js'`. Undefined for a path that is
 * in no node_modules directory.
 */
export function splitNodeModulesPath(path: string): [before: string, inside: string] | undefined {
  const index = path.lastIndexOf(NODE_MODULES)
  return index === -1 ? undefined : [path.slice(0, index), path.slice(index + NODE_MODULES.length)]
}
