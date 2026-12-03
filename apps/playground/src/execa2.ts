import ansiColors from 'ansi-colors'
import { runProgram } from '@bemoje/node/runProgram'

// The bin of the installed package glob, through yarn, each line of what it prints as it comes
const { exitCode } = await runProgram('yarn', ['glob', 'libs/*/*.md'], {
  env: { FORCE_COLOR: 'true' },
  onLine: (line) => console.log(line.includes('template') ? ansiColors.red(line) : line),
})
console.log('Done', exitCode)
