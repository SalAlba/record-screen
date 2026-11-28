import { loadJob } from './config/load.js'
import { STAGES } from './constants.js'
import { logInfo, logSuccess, logWarn } from './utils/log.js'

const runLoginStub = async () => logWarn('login: not implemented yet')
const runRecordStub = async (job) => logWarn(`record: not implemented yet (${job.name}, ${job.lang})`)
const runEditStub = async (job) => logWarn(`edit: not implemented yet (${job.name}, ${job.lang})`)
const runFrameStub = async (job) => logWarn(`frame: not implemented yet (${job.name}, ${job.frame}, ${job.ratio})`)

const STAGE_RUNNERS = { record: runRecordStub, edit: runEditStub, frame: runFrameStub }

export const selectStages = (command, dry) => {
  if (dry) return ['record']
  if (command === 'make') return STAGES
  return [command]
}

export const runPipeline = async (args) => {
  if (args.command === 'login') return runLoginStub()
  const job = await loadJob(args)
  for (const stage of selectStages(args.command, args.dry)) {
    logInfo(`${stage} → ${job.name} [${job.lang}]`)
    await STAGE_RUNNERS[stage](job)
  }
  logSuccess(`${args.command} done`)
}
