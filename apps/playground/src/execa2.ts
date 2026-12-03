import ansiColors from 'ansi-colors'
import { run } from '@bemoje/run/run'

// The bin of the installed package glob, through yarn, each line of what it prints as it comes
const { exitCode } = await run('yarn', ['glob', 'libs/*/*.md'], {
  env: { FORCE_COLOR: 'true' },
  reject: false,
  onLine: (line) => console.log(line.includes('template') ? ansiColors.red(line) : line),
})
console.log('Done', exitCode)
