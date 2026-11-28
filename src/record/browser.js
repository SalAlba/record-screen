import { chromium } from 'playwright'
import { ACTION_TIMEOUT_MS, HEADLESS } from '../constants.js'
import { logWarn } from '../utils/log.js'
import { contextOptionsFor, isTouchDevice, scaleFor, videoSizeFor } from './device.js'
import { installOverlay } from './overlay.js'

const overlayOptionsFor = (job) => ({
  touch: isTouchDevice(job),
  cursor: job.cursor !== false,
  highlight: job.effects.highlight === true,
  brand: job.brand,
})

const launchArgsFor = (job) => [`--force-device-scale-factor=${scaleFor(job)}`]

const openPage = async (browser, job, storageState) => {
  const context = await browser.newContext({ ...contextOptionsFor(job), storageState: storageState ?? undefined })
  await installOverlay(context, overlayOptionsFor(job))
  const page = await context.newPage()
  page.setDefaultTimeout(ACTION_TIMEOUT_MS)
  return { context, page }
}

export const closeBrowser = async (session) => {
  try {
    await session.browser.close()
  } catch (error) {
    logWarn(`Could not close the browser: ${error.message}`)
  }
}

export const launchBrowser = async (job, storageState) => {
  const browser = await chromium.launch({ headless: HEADLESS, args: launchArgsFor(job) })
  try {
    const { context, page } = await openPage(browser, job, storageState)
    return { browser, context, page, video: videoSizeFor(job), scale: scaleFor(job) }
  } catch (error) {
    await closeBrowser({ browser })
    throw error
  }
}
