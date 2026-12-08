import type { Config } from '../../../config'
import colors from 'ansi-colors'

export function printTrimAmount(config: Config, filepaths: string[]): void {
  const trimAmount = filepaths.length - config.maxResults
  if (!config.maxResults || trimAmount <= 0) {
    return
  }
  console.log(colors.yellow(`${trimAmount.toString()} results not shown.`))
}
