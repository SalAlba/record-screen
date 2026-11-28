import { CURSOR, HIGHLIGHT, OVERLAY_STYLE } from '../constants.js'
import { overlayScript } from './overlay-script.js'

export const installOverlay = async (context, options) => {
  await context.addInitScript(overlayScript, { ...options, sizes: CURSOR, ring: HIGHLIGHT, style: OVERLAY_STYLE })
}

const isNavigationError = (error) => /Execution context was destroyed|navigat/i.test(error.message)

const evaluateOverlay = async (page, script, argument) => {
  try {
    await page.evaluate(script, argument)
  } catch (error) {
    if (!isNavigationError(error)) throw error
  }
}

export const showHighlight = async (page, box) => {
  await evaluateOverlay(page, (target) => window.__recordOverlay?.showHighlight(target), box)
}

export const hideHighlight = async (page) => {
  await evaluateOverlay(page, () => window.__recordOverlay?.hideHighlight())
}

export const showTouchDot = async (page, point) => {
  await evaluateOverlay(page, (target) => window.__recordOverlay?.showTouchDot(target), point)
}
