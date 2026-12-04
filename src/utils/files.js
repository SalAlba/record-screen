import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { BUILD_FILES, FILE_EXTENSIONS, PATHS } from '../constants.js'

export const toPosixPath = (path) => path.replaceAll('\\', '/')

export const fileExists = (path) => existsSync(path)

export const ensureDir = async (dir) => {
  await mkdir(dir, { recursive: true })
  return dir
}

export const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))

export const writeJson = async (path, data) => {
  await ensureDir(dirname(path))
  await writeFile(path, `${JSON.stringify(data, null, 2)}\n`)
  return path
}

export const hashText = (text) => createHash('sha256').update(text).digest('hex')

export const tutorialPath = (name) => `${PATHS.tutorials}/${name}${FILE_EXTENSIONS.tutorial}`

export const audioPath = (tutorial, lang, stepId) =>
  `${PATHS.audio}/${tutorial}/${lang}/${stepId}${FILE_EXTENSIONS.audio}`

export const ttsCachePath = (hash) => `${PATHS.ttsCache}/${hash}${FILE_EXTENSIONS.audio}`

export const frameDir = (name) => `${PATHS.frames}/${name}`

export const sfxPath = (name) => `${PATHS.sfx}/${name}`

export const buildDir = (tutorial, lang) => `${PATHS.build}/${tutorial}/${lang}`

export const buildPath = (tutorial, lang, key) => `${buildDir(tutorial, lang)}/${BUILD_FILES[key]}`

export const inspectPath = (slug, extension) => `${PATHS.inspect}/${slug}${extension}`

export const outputPath = (tutorial, lang, ratio) =>
  `${PATHS.output}/${tutorial}-${lang}-${ratio.replace(':', 'x')}${FILE_EXTENSIONS.video}`
