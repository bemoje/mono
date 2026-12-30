import { runNpmBin } from '../src/runNpmBin'

const { stdout } = await runNpmBin('tsc', ['--version'], { of: 'typescript' })
console.log(stdout)
