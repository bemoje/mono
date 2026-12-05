import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { testFileOf } from './testFileOf'

/**
 * The test of the index of a lib, from its src folder, which the task index-ts writes: in src/tests/, a folder of src/ other
 * than types/, so that it is no export of the lib (`createLibIndexFiles`).
 */
export const LIB_INDEX_TEST_FILE = `tests/${testFileOf(WorkspaceEntryFile.lib)}`
