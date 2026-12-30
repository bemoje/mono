import { runBashCommand } from '../src/runBashCommand'

const { stdout } = await runBashCommand('ls "$1" | wc -l', ['libs/run'])
console.log(stdout)
