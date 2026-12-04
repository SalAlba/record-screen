import { resolveAudio } from '../audio/resolve.js'
import { ensureSession } from '../auth/session.js'
import { buildDir, buildPath, ensureDir, writeJson } from '../utils/files.js'
import { logInfo, logWarn } from '../utils/log.js'
import { closeBrowser, launchBrowser } from './browser.js'
import { captureTime, encodeFrames, startCapture, stopCapture } from './capture.js'
import { centerOf } from './cursor.js'
import { getActionName, targetSelectorOf } from './targets.js'
import { recordStep, runDryStep } from './step.js'
import { SILENT_CLIP, createTimeline } from './timeline.js'
import { roundTime } from './timing.js'

const createContext = (session, job, timeline, now) => ({
  page: session.page,
  job,
  session,
  cursor: centerOf({ x: 0, y: 0, ...session.page.viewportSize() }),
  now,
  markClick: () => timeline?.clicks.push(roundTime(now())),
  markKey: () => timeline?.keys.push(roundTime(now())),
})

const stepError = (job, step, error) => {
  const reason = error.message.split('\n')[0]
  const screenshotHint = job.dry ? '' : ` and the screenshot at ${buildPath(job.name, job.lang, 'error')}`
  const selector = targetSelectorOf(step)
  const target = selector ? ` on "${selector}"` : ''
  return new Error(
    `Step "${step.id}" (${getActionName(step)}${target}) failed: ${reason}\n` +
      `Check the selector or value of this step in tutorial "${job.name}"${screenshotHint}.`,
    { cause: error },
  )
}

const runEachStep = async (job, runOne) => {
  for (const step of job.steps) {
    try {
      await runOne(step)
    } catch (error) {
      throw stepError(job, step, error)
    }
  }
}

const runDry = async (session, job) => {
  const ctx = createContext(session, job, null, () => 0)
  await runEachStep(job, (step) => runDryStep(ctx, step))
  logInfo(`dry run passed: ${job.steps.length} steps`)
  return null
}

const runLive = async (session, job, audio) => {
  const timeline = createTimeline(job, session)
  const capture = await startCapture(session.page, buildPath(job.name, job.lang, 'frames'))
  const ctx = createContext(session, job, timeline, () => captureTime(capture))
  await runEachStep(job, (step) => recordStep(ctx, step, audio[step.id] ?? SILENT_CLIP, timeline))
  const duration = captureTime(capture)
  const frames = await stopCapture(capture)
  const rawPath = await encodeFrames(frames, job, duration)
  timeline.duration = roundTime(duration)
  const timelinePath = await writeJson(buildPath(job.name, job.lang, 'timeline'), timeline)
  logInfo(`recorded ${rawPath} and ${timelinePath}`)
  return timeline
}

const saveErrorScreenshot = async (session, job) => {
  try {
    await ensureDir(buildDir(job.name, job.lang))
    await session.page.screenshot({ path: buildPath(job.name, job.lang, 'error') })
  } catch (error) {
    logWarn(`Could not save error.png: ${error.message}`)
  }
}

const openSession = async (job) => {
  const storageState = job.login ? await ensureSession() : null
  return launchBrowser(job, storageState)
}

export const runRecord = async (job) => {
  const audio = job.dry ? {} : await resolveAudio(job)
  const session = await openSession(job)
  try {
    return job.dry ? await runDry(session, job) : await runLive(session, job, audio)
  } catch (error) {
    if (!job.dry) await saveErrorScreenshot(session, job)
    throw error
  } finally {
    await closeBrowser(session)
  }
}
