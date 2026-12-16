import repo from '../../../../repo.config.ts'
import { testFileOf } from './testFileOf'

/**
 * The test of the index of a lib, from its src folder, which `dk cleanup` writes: in a folder of src/ other than
 * types/, so that it is no export of the lib (`createLibIndexFiles`).
 */
export const LIB_INDEX_TEST_FILE = `${repo.workspace.tests}/${testFileOf(repo.workspace.entry.lib)}`
