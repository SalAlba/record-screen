import { logInAndSave } from './auth/login.js'
import { loadJob } from './config/load.js'
import { STAGES } from './constants.js'
import { runEdit } from './edit/run.js'
import { runFrame } from './frame/run.js'
import { runInspect } from './inspect/run.js'
import { runRecord } from './record/run.js'
import { logInfo, logSuccess } from './utils/log.js'

const STAGE_RUNNERS = { record: runRecord, edit: runEdit, frame: runFrame }

export const selectStages = (command, dry) => {
  if (dry) return ['record']
  if (command === 'make') return STAGES
  return [command]
}

const runLogin = async () => {
  const path = await logInAndSave()
  logSuccess(`login saved to ${path}`)
}

export const runPipeline = async (args) => {
  if (args.command === 'login') return runLogin()
  if (args.command === 'inspect') return runInspect({ url: args.tutorial, device: args.device, after: args.after })
  const job = await loadJob(args)
  const mode = job.dry ? ' (dry)' : ''
  for (const stage of selectStages(args.command, args.dry)) {
    logInfo(`${stage}${mode} → ${job.name} [${job.lang}]`)
    await STAGE_RUNNERS[stage](job)
  }
  logSuccess(`${args.command}${mode} done`)
}
