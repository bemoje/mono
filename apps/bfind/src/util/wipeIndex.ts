import { INDEX_DATA_DIRPATH } from '../constants'
import fs from 'fs-extra'

export function wipeIndex(): void {
  fs.removeSync(INDEX_DATA_DIRPATH)
}
