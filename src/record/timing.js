import { MS_PER_SECOND, STEP_TIMING } from '../constants.js'

export const toSeconds = (ms) => ms / MS_PER_SECOND

export const roundTime = (seconds) => Math.round(seconds * MS_PER_SECOND) / MS_PER_SECOND

export const minimumStepMs = (step, clip) => {
  if (clip.duration > 0) return clip.duration * MS_PER_SECOND + STEP_TIMING.voicePaddingMs
  return STEP_TIMING.silentStepMs + (step.pause ?? 0)
}

export const padStep = async (ctx, step, clip, start) => {
  const elapsedMs = (ctx.now() - start) * MS_PER_SECOND
  const remainingMs = minimumStepMs(step, clip) - elapsedMs
  if (remainingMs > 0) await ctx.page.waitForTimeout(remainingMs)
}
