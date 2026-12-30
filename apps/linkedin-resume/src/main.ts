import { CONFIG_PATH } from './constants'
import type { CliOptions } from './types/CliOptions'
import { Command } from 'commander'
import { isTerminalColorSupported } from '@bemoje/node/isTerminalColorSupported'
import { loadUserConfig } from './loadUserConfig'
import pkg from '../package.json' with { type: 'json' }
import { renderPdfFromHtml } from './renderPdfFromHtml'
import { renderResumeHtml } from './renderResumeHtml'
import { renderResumeJson } from './renderResumeJson'
import { renderResumeMd } from './renderResumeMd'
import { runProgram } from '@bemoje/run/runProgram'
import { scrapeLinkedIn } from './scrapeLinkedIn'
import { timer } from '@bemoje/node/timer'
import { userLogin } from './userLogin'

isTerminalColorSupported()

const cli = new Command('linkedin-resume')
  .version(pkg.version)
  .description(pkg.description)

  .option('-o, --outpath <filepath>', 'output filepath (overrides config)')

  .option('-d, --debug', 'enable debug output')
  .option('-r, --render', 'skip scraping, only render')
  .option('-n, --no-headless', 'show scraping browser window')
  .option('-k, --keep-open', 'keep browser open after scraping')

  .action(async (options: CliOptions) => {
    await timer('', async (logger) => {
      const config = await loadUserConfig()

      if (options.debug) {
        logger.debug({ argv: process.argv, config, options })
      }

      if (!options.render) {
        await timer('login', (logger) => {
          return userLogin(options, logger)
        })
        await timer('scrape', (logger) => {
          return scrapeLinkedIn(options, logger)
        })
      }

      await timer('render', async (logger) => {
        await renderResumeJson(logger)
        await renderResumeHtml(logger)
        await renderResumeMd(logger)
        await renderPdfFromHtml(options, logger)
      })
    })
  })

cli
  .command('config')
  .description('Create or update config file with LinkedIn username and other settings')
  .option('--path', 'print the path to the config file and exit')
  .action(async (options: CliOptions & { path?: string }) => {
    await loadUserConfig()

    if (options.path) {
      console.log(CONFIG_PATH)
      return
    }

    // The path is an argument of its own: no shell reads it, whatever it holds
    await runProgram('code', ['-w', CONFIG_PATH], { stdio: 'inherit' })
  })

void cli.parseAsync()
