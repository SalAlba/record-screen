import { parseArgs } from 'node:util'
import { COMMANDS, DEFAULT_RATIO, RATIOS } from './constants.js'
import { runPipeline } from './pipeline.js'
import { logError } from './utils/log.js'

const CLI_OPTIONS = {
  lang: { type: 'string' },
  frame: { type: 'string' },
  ratio: { type: 'string', default: DEFAULT_RATIO },
  dry: { type: 'boolean', default: false },
}

const USAGE = 'Usage: pnpm <make|record|edit|frame> <tutorial> [--lang ar] [--frame name] [--ratio 16:9] [--dry] | pnpm login'

const parseCliArgs = (argv) => {
  const { values, positionals } = parseArgs({ args: argv, options: CLI_OPTIONS, allowPositionals: true })
  const [command, tutorial] = positionals
  return { command, tutorial, ...values }
}

const validateCliArgs = (args) => {
  if (!COMMANDS.includes(args.command)) throw new Error(`Unknown command "${args.command}".\n${USAGE}`)
  if (args.command === 'login') return args
  if (!args.tutorial) throw new Error(`Missing tutorial name for "${args.command}".\n${USAGE}`)
  if (!RATIOS[args.ratio]) throw new Error(`Unknown ratio "${args.ratio}". Use one of: ${Object.keys(RATIOS).join(', ')}`)
  return args
}

const main = async () => {
  try {
    const args = validateCliArgs(parseCliArgs(process.argv.slice(2)))
    await runPipeline(args)
  } catch (error) {
    logError(error.message)
    process.exitCode = 1
  }
}

await main()
