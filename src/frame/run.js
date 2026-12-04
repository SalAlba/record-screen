import { copyFile, writeFile } from 'node:fs/promises'
import { FFMPEG, FRAME_NONE, PATHS, RATIOS, VIDEO } from '../constants.js'
import { buildPath, ensureDir, fileExists, outputPath } from '../utils/files.js'
import { probeVideo, quotePath, runFfmpeg } from '../utils/ffmpeg.js'
import { logInfo, logSuccess } from '../utils/log.js'
import { framePaths, renderAssets } from './assets.js'
import { detectScreen } from './detect-screen.js'
import { buildFilter, buildInputs } from './graph.js'
import { isSvg, readImageSize } from './image-size.js'
import { computeLayout } from './layout.js'
import { loadFrame } from './load.js'

const resolveScreen = async (frame) => {
  if (!frame.image) return null
  if (frame.screen !== 'auto') return { radius: 0, ...frame.screen }
  if (isSvg(frame.image)) {
    throw new Error(`Frame "${frame.name}": "screen": "auto" works with PNG only. Set "screen" to { x, y, width, height, radius } for SVG.`)
  }
  return detectScreen(frame.image)
}

const videoRadius = (frame, layout, screen) => {
  if (!frame.image) return frame.radius
  return Math.round((screen.radius * layout.image.width) / frame.imageSize.width)
}

const prepareFrame = async (name) => {
  const frame = await loadFrame(name)
  if (!frame.image) return frame
  return { ...frame, imageSize: await readImageSize(frame.image) }
}

const encodeArgs = (inputs, graph, output) => [
  ...inputs,
  '-filter_complex_script', quotePath(graph),
  '-map', '"[out]"', '-map', '"0:a?"',
  '-c:v', VIDEO.codec, '-preset', FFMPEG.preset, '-crf', VIDEO.crf, '-pix_fmt', VIDEO.pixelFormat,
  '-c:a', 'copy', quotePath(output),
]

const composeFrame = async (job, edited, output) => {
  const frame = await prepareFrame(job.frame)
  const video = await probeVideo(edited)
  const screen = await resolveScreen(frame)
  const layout = computeLayout({ canvas: RATIOS[job.ratio], video, frame, screen })
  const radius = videoRadius(frame, layout, screen)
  const paths = framePaths(job)
  const assets = await renderAssets(frame, layout, radius, paths)
  const { args, labels } = buildInputs(edited, assets, video.fps)
  await writeFile(paths.graph, buildFilter(layout, labels))
  await runFfmpeg(encodeArgs(args, paths.graph, output))
}

export const runFrame = async (job) => {
  const edited = buildPath(job.name, job.lang, 'edited')
  if (!fileExists(edited)) throw new Error(`Frame: ${edited} not found. Run pnpm run edit ${job.name} --lang ${job.lang} first.`)
  const output = outputPath(job.name, job.lang, job.ratio)
  await ensureDir(PATHS.output)
  if (job.frame === FRAME_NONE) {
    await copyFile(edited, output)
    logSuccess(`Frame skipped, copied ${output}`)
    return output
  }
  logInfo(`Frame "${job.frame}" at ${job.ratio}`)
  await composeFrame(job, edited, output)
  logSuccess(`Framed video ${output}`)
  return output
}
