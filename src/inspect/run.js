import { ensureSession } from '../auth/session.js'
import { loadConfig, loadJob } from '../config/load.js'
import { DEFAULT_DEVICE, DEFAULT_RATIO, FILE_EXTENSIONS, INSPECT, LOGIN, PATHS } from '../constants.js'
import { closeBrowser, launchBrowser } from '../record/browser.js'
import { ensureDir, inspectPath, writeJson } from '../utils/files.js'
import { logSuccess, logTable } from '../utils/log.js'
import { collectElements } from './elements.js'
import { replaySteps, waitForSettle } from './replay.js'

const loadReplayJob = async (after) => {
  if (!after) return null
  return loadJob({ command: 'inspect', tutorial: after, ratio: DEFAULT_RATIO, dry: true })
}

const createJob = async (device, replayJob) => {
  const { brand } = await loadConfig()
  const base = replayJob ?? { name: 'inspect', device: DEFAULT_DEVICE, steps: [], login: true }
  return { ...base, device: device ?? base.device, brand, cursor: false, effects: {} }
}

const needsSession = (url, job) => Boolean(LOGIN.email) && job.login && !INSPECT.loginPagePattern.test(url)

const toSlug = (url, job, replayJob) => {
  const page = url.replace(/^[a-z]+:\/+/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
  const name = `${page.slice(0, INSPECT.maxSlugLength)}-${job.device}`
  return replayJob ? `${name}-after-${replayJob.name}` : name
}

const openUrl = async (page, url) => {
  try {
    await page.goto(url)
  } catch (error) {
    throw new Error(`Could not open ${url}: ${error.message.split('\n')[0]}\nCheck the URL and your network.`, { cause: error })
  }
  await waitForSettle(page)
}

const toRow = ({ tag, text, selector, box }) => ({ tag, text, selector, box: `${box.x},${box.y} ${box.width}x${box.height}` })

const saveReport = async (page, slug, elements) => {
  await ensureDir(PATHS.inspect)
  const screenshot = inspectPath(slug, FILE_EXTENSIONS.screenshot)
  await page.screenshot({ path: screenshot })
  const data = await writeJson(inspectPath(slug, FILE_EXTENSIONS.data), { url: page.url(), elements })
  logSuccess(`${elements.length} elements → ${data}`)
  logSuccess(`screenshot → ${screenshot}`)
}

export const runInspect = async ({ url, device, after }) => {
  const replayJob = await loadReplayJob(after)
  const job = await createJob(device, replayJob)
  const storageState = needsSession(url, job) ? await ensureSession() : null
  const session = await launchBrowser(job, storageState)
  try {
    await openUrl(session.page, url)
    if (replayJob) await replaySteps(session, job)
    const elements = await collectElements(session.page)
    logTable(elements.map(toRow))
    await saveReport(session.page, toSlug(url, job, replayJob), elements)
  } finally {
    await closeBrowser(session)
  }
}
