import { roundTime } from './timing.js'

export const SILENT_CLIP = { path: null, duration: 0 }

export const createTimeline = (job, session) => ({
  tutorial: job.name,
  lang: job.lang,
  device: job.device,
  fps: job.fps,
  viewport: session.video,
  duration: 0,
  steps: [],
  zooms: [],
  keys: [],
  clicks: [],
})

export const toVideoBox = (box, scale) => {
  if (!box) return null
  return {
    x: Math.round(box.x * scale),
    y: Math.round(box.y * scale),
    width: Math.round(box.width * scale),
    height: Math.round(box.height * scale),
  }
}

export const createStepEntry = (ctx, step, clip, { action, start, end, box }) => ({
  id: step.id,
  action,
  start: roundTime(start),
  end: roundTime(end),
  box: toVideoBox(box, ctx.session.scale),
  text: step.say?.[ctx.job.lang] ?? null,
  audio: clip.path,
  audioDuration: clip.duration,
})

export const createZoomEntry = (ctx, zoom) => ({
  ...zoom,
  start: roundTime(zoom.start),
  box: toVideoBox(zoom.box, ctx.session.scale),
})
