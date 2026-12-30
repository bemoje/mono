import repo from '../../../../../repo.config.ts'

const NODE_MODULES = `${repo.paths.nodeModules}/`

/**
 * Cuts the path of a file of an installed package at its last node_modules folder: what comes before that folder, the
 * folder the package is installed for ('' or ending in a slash), and the path of the file in it, which starts with the
 * package's name: `'a/node_modules/upath/index.js'` gives `'a/'` and `'upath/index.js'`. Undefined for a path that is
 * in no node_modules folder.
 */
export function splitNodeModulesPath(path: string): [before: string, inside: string] | undefined {
  const index = path.lastIndexOf(NODE_MODULES)
  return index === -1 ? undefined : [path.slice(0, index), path.slice(index + NODE_MODULES.length)]
}
