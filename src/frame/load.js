import { readdir } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { FILE_EXTENSIONS, FRAME_DEFAULTS, PATHS } from '../constants.js'
import { fileExists, frameDir, readJson, toPosixPath } from '../utils/files.js'
import { validateFrame } from './validate.js'

const listFrames = async () => {
  if (!fileExists(PATHS.frames)) return []
  const entries = await readdir(PATHS.frames, { withFileTypes: true })
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
}

const missingFrameError = async (name, path) => {
  const available = await listFrames()
  const list = available.length ? available.join(', ') : 'none'
  return new Error(`Frame "${name}" not found at ${path}. Available frames: ${list}. Use --frame none to skip.`)
}

const readFrameJson = async (name, path) => {
  try {
    return await readJson(path)
  } catch (error) {
    throw new Error(`Frame "${name}": ${path} is not valid JSON: ${error.message}`)
  }
}

const resolveAsset = (name, dir, asset) => {
  if (!asset) return asset
  const path = toPosixPath(isAbsolute(asset) ? asset : resolve(dir, asset))
  if (!fileExists(path)) throw new Error(`Frame "${name}": asset not found at ${path}. Check frame.json paths.`)
  return path
}

const resolveBackground = (name, dir, background) => {
  if (background.type !== 'image') return background
  return { ...background, src: resolveAsset(name, dir, background.src) }
}

export const loadFrame = async (name) => {
  const dir = frameDir(name)
  const path = `${dir}/${FILE_EXTENSIONS.frameConfig}`
  if (!fileExists(path)) throw await missingFrameError(name, path)
  const frame = validateFrame(name, { ...FRAME_DEFAULTS, ...(await readFrameJson(name, path)) })
  return {
    ...frame,
    name,
    background: resolveBackground(name, dir, frame.background),
    image: resolveAsset(name, dir, frame.image),
  }
}
