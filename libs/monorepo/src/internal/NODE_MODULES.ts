import { RepoFolder } from '../repo/RepoFolder'

/**
 * The folder that packages are installed in, as a part of a path, with the slash that ends it: the path of a file of an
 * installed package holds it, and what follows its last one is the path of the file in node_modules.
 */
export const NODE_MODULES = `${RepoFolder.nodeModules}/`
