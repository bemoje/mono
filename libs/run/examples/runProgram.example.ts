import { runProgram } from '../src/runProgram'

const { stdout } = await runProgram('git', ['status', '--short'])
console.log(stdout)
