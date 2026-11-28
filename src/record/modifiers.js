import { BLUR, ZOOM } from '../constants.js'
import { boxOf, getActionName, targetSelectorOf } from './targets.js'
import { toSeconds } from './timing.js'

const blurElement = (element, { amount, duration }) => {
  const previous = element.style.filter
  element.style.filter = `blur(${amount}px)`
  if (duration === null) return
  setTimeout(() => {
    element.style.filter = previous
  }, duration)
}

export const applyBlur = async (ctx, step) => {
  if (!step.blur) return
  const { target, duration, amount } = step.blur
  const locator = ctx.page.locator(target).first()
  await locator.waitFor({ state: 'attached' })
  await locator.evaluate(blurElement, { amount: amount ?? BLUR.amountPx, duration: duration ?? null })
}

export const applyWaits = async (ctx, step) => {
  if (step.waitFor) await ctx.page.locator(step.waitFor).first().waitFor({ state: 'visible' })
  if (step.pause) await ctx.page.waitForTimeout(step.pause)
}

export const collectZoom = async (ctx, step, start) => {
  if (!step.zoom) return null
  const selector = step.zoom.target ?? targetSelectorOf(step)
  if (!selector) throw new Error(`"zoom" needs a "target" selector on a "${getActionName(step)}" step`)
  const box = await boxOf(ctx.page, selector)
  return {
    stepId: step.id,
    start,
    hold: toSeconds(step.zoom.hold ?? ZOOM.defaultHoldMs),
    scale: step.zoom.scale ?? ZOOM.defaultScale,
    box,
  }
}
