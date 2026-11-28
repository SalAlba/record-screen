import { writeFile, rm } from 'node:fs/promises'
import { CAPTURE, FFMPEG, FRAME_IMAGE_EXTENSION, MS_PER_SECOND, VIDEO } from '../constants.js'
import { quotePath, runFfmpeg } from '../utils/ffmpeg.js'
import { buildPath, ensureDir, toPosixPath } from '../utils/files.js'
import { videoSizeFor } from './device.js'

const DURATION_DIGITS = 6

const wallSeconds = () => Date.now() / MS_PER_SECOND

const acknowledge = async (capture, sessionId) => {
  try {
    await capture.client.send('Page.screencastFrameAck', { sessionId })
  } catch {
    return
  }
}

const saveFrame = async (capture, path, data) => {
  try {
    await writeFile(path, Buffer.from(data, 'base64'))
  } catch (error) {
    capture.writeErrors.push(error)
  }
}

const handleFrame = async (capture, { data, metadata, sessionId }) => {
  const path = `${capture.framesDir}/${capture.frames.length}${FRAME_IMAGE_EXTENSION}`
  const timestamp = metadata.timestamp ?? wallSeconds()
  capture.frames.push({ path, time: Math.max(timestamp - capture.origin, 0) })
  capture.writes.push(saveFrame(capture, path, data))
  await acknowledge(capture, sessionId)
}

export const startCapture = async (page, framesDir) => {
  await rm(framesDir, { recursive: true, force: true })
  await ensureDir(framesDir)
  const client = await page.context().newCDPSession(page)
  const capture = { client, framesDir, frames: [], writes: [], writeErrors: [], origin: wallSeconds() }
  client.on('Page.screencastFrame', (event) => handleFrame(capture, event))
  await client.send('Page.startScreencast', CAPTURE)
  return capture
}

export const captureTime = (capture) => wallSeconds() - capture.origin

export const stopCapture = async (capture) => {
  await capture.client.send('Page.stopScreencast')
  await capture.client.detach()
  await Promise.all(capture.writes)
  if (capture.writeErrors.length > 0) throw new Error(`Could not save a captured frame: ${capture.writeErrors[0].message}`)
  return [...capture.frames].sort((a, b) => a.time - b.time)
}

const frameDurations = (frames, duration) =>
  frames.map((frame, index) => {
    const start = index === 0 ? 0 : frame.time
    const end = frames[index + 1]?.time ?? duration
    return Math.max(end - start, 0)
  })

const frameListLine = (frame) => `file '${toPosixPath(frame.path)}'`

const buildFrameList = (frames, duration) => {
  const durations = frameDurations(frames, duration)
  const lines = frames.flatMap((frame, index) => [frameListLine(frame), `duration ${durations[index].toFixed(DURATION_DIGITS)}`])
  return [...lines, frameListLine(frames.at(-1))].join('\n')
}

const encodeArgs = (job, listPath, rawPath, duration) => {
  const { width, height } = videoSizeFor(job)
  const filter = `fps=${job.fps},scale=${width}:${height},setsar=1,format=${VIDEO.pixelFormat}`
  return [
    '-f', 'concat', '-safe', '0', '-i', quotePath(listPath),
    '-vf', filter, '-c:v', VIDEO.codec, '-preset', FFMPEG.preset, '-crf', VIDEO.crf,
    '-t', duration, '-r', job.fps, '-an', quotePath(rawPath),
  ]
}

export const encodeFrames = async (frames, job, duration) => {
  const usable = frames.filter((frame) => frame.time <= duration)
  if (usable.length === 0) throw new Error('No screencast frames were captured. Check that the page renders in headless Chromium.')
  const listPath = buildPath(job.name, job.lang, 'frameList')
  const rawPath = buildPath(job.name, job.lang, 'raw')
  await writeFile(listPath, `${buildFrameList(usable, duration)}\n`)
  await runFfmpeg(encodeArgs(job, listPath, rawPath, duration))
  return rawPath
}
