import { logStep } from '../utils/log.js'
import { getActionName, runAction } from './actions.js'
import { applyBlur, applyWaits, collectZoom } from './modifiers.js'
import { hideHighlight, showHighlight } from './overlay.js'
import { restoreCursor } from './pointer.js'
import { createStepEntry, createZoomEntry } from './timeline.js'
import { padStep } from './timing.js'

const highlightOn = (ctx, box) => Boolean(box) && ctx.job.effects.highlight === true

export const runDryStep = async (ctx, step) => {
  logStep(step.id, `${getActionName(step)} (dry)`)
  await applyBlur(ctx, step)
  await runAction(ctx, step)
  await restoreCursor(ctx)
  await collectZoom(ctx, step, 0)
  await applyWaits(ctx, step)
}

export const recordStep = async (ctx, step, clip, timeline) => {
  const action = getActionName(step)
  logStep(step.id, action)
  const start = ctx.now()
  await applyBlur(ctx, step)
  const { box } = await runAction(ctx, step)
  await restoreCursor(ctx)
  if (highlightOn(ctx, box)) await showHighlight(ctx.page, box)
  const zoom = await collectZoom(ctx, step, start)
  await applyWaits(ctx, step)
  await padStep(ctx, step, clip, start)
  if (highlightOn(ctx, box)) await hideHighlight(ctx.page)
  timeline.steps.push(createStepEntry(ctx, step, clip, { action, start, end: ctx.now(), box }))
  if (zoom) timeline.zooms.push(createZoomEntry(ctx, zoom))
}
