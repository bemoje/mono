/**
 * The version of the record file. A file of another version counts as empty. Version 2: what is kept of an input file
 * of a `'related'` task is the fingerprint of its closure, not its hash. Version 3: so is what is kept of a config file
 * that the import graph has, for every task.
 */
const recordVersion = 3

export default recordVersion
