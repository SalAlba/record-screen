import { writeFile } from 'node:fs/promises'
import { BUILD_FILES, EDIT_LABELS, FFMPEG, VIDEO } from '../constants.js'
import { quotePath, runFfmpeg } from '../utils/ffmpeg.js'
import { buildPath, fileExists, readJson, toPosixPath } from '../utils/files.js'
import { logInfo, logSuccess } from '../utils/log.js'
import { buildAudioMix } from './audio-mix.js'
import { writeSubtitles } from './subtitles.js'
import { buildZoomFilter, collectZooms } from './zoom.js'


const requireInput = (path, job) => {
  if (fileExists(path)) return
  throw new Error(`edit: ${path} not found for ${job.name} [${job.lang}]. Run pnpm record first (or pnpm make).`)
}

const escapeFilterPath = (path) => {
  if (path.includes("'")) throw new Error(`edit: the path ${path} contains a quote, which the ffmpeg ass filter cannot read. Move the project to a folder without quotes.`)
  return toPosixPath(path).replaceAll(':', '\\:')
}

const videoChain = (zoomFilter, subtitlesPath) => {
  const subtitles = subtitlesPath ? `ass=filename='${escapeFilterPath(subtitlesPath)}'` : null
  const filters = [zoomFilter, subtitles].filter(Boolean)
  return `[0:v]${filters.length > 0 ? filters.join(',') : 'null'}${EDIT_LABELS.video}`
}

const audioChain = (mix, duration) => mix?.filter ?? `anullsrc,atrim=duration=${duration}${EDIT_LABELS.audio}`

const encodeArgs = () => [
  '-c:v', VIDEO.codec,
  '-preset', FFMPEG.preset,
  '-crf', VIDEO.crf,
  '-pix_fmt', VIDEO.pixelFormat,
  '-c:a', VIDEO.audioCodec,
  '-b:a', VIDEO.audioBitrate,
]

const describe = (zoomFilter, subtitlesPath, mix) =>
  `zoom ${zoomFilter ? 'on' : 'off'}, subtitles ${subtitlesPath ? 'on' : 'off'}, audio ${mix ? 'mixed' : 'silent'}`

const writeGraph = async (job, timeline) => {
  const zoomFilter = buildZoomFilter(collectZooms(timeline, job.effects), timeline.viewport)
  const subtitlesPath = job.effects.subtitles ? await writeSubtitles(timeline, job) : null
  const mix = buildAudioMix(timeline, job.effects)
  const path = buildPath(job.name, job.lang, 'graph')
  await writeFile(path, `${videoChain(zoomFilter, subtitlesPath)};\n${audioChain(mix, timeline.duration)}\n`)
  logInfo(`edit: ${describe(zoomFilter, subtitlesPath, mix)}`)
  return { path, mix }
}

export const runEdit = async (job) => {
  const rawPath = buildPath(job.name, job.lang, 'raw')
  const timelinePath = buildPath(job.name, job.lang, 'timeline')
  requireInput(rawPath, job)
  requireInput(timelinePath, job)
  const graph = await writeGraph(job, await readJson(timelinePath))
  const editedPath = buildPath(job.name, job.lang, 'edited')
  const audioInputs = (graph.mix?.inputs ?? []).flatMap((path) => ['-i', path])
  await runFfmpeg([
    '-i', quotePath(rawPath),
    ...audioInputs,
    '-filter_complex_script', quotePath(graph.path),
    '-map', `"${EDIT_LABELS.video}"`,
    '-map', `"${graph.mix?.label ?? EDIT_LABELS.audio}"`,
    ...encodeArgs(),
    quotePath(editedPath),
  ])
  logSuccess(`edit: ${BUILD_FILES.edited} ready`)
  return editedPath
}
