import { basename } from 'node:path'
import { DEVICES, FILE_EXTENSIONS, FRAME_NONE, PAGE_ZOOM, PATHS, STEP_ACTIONS, STEP_MODIFIERS } from '../constants.js'
import { fileExists, readJson, toPosixPath, tutorialPath } from '../utils/files.js'

const STEP_KEYS = ['id', 'say', ...STEP_ACTIONS, ...STEP_MODIFIERS]

const readJsonFile = async (path, label) => {
  if (!fileExists(path)) throw new Error(`${label} not found at ${path}.`)
  try {
    return await readJson(path)
  } catch (error) {
    throw new Error(`${label} at ${path} is not valid JSON: ${error.message}`)
  }
}

export const loadConfig = async () => readJsonFile(PATHS.config, 'config.json')

const tutorialNameFrom = (input) => basename(toPosixPath(input), FILE_EXTENSIONS.tutorial)

const stepLabel = (step, index) => (step?.id ? `step "${step.id}"` : `step #${index + 1}`)

const findStepError = (step, index, seenIds) => {
  const label = stepLabel(step, index)
  if (typeof step?.id !== 'string' || !step.id) return `${label} has no "id"`
  if (seenIds.has(step.id)) return `${label} has a duplicate id`
  const actions = Object.keys(step).filter((key) => STEP_ACTIONS.includes(key))
  if (actions.length !== 1) return `${label} needs exactly one action (${STEP_ACTIONS.join(', ')}), found ${actions.length}`
  const unknownKey = Object.keys(step).find((key) => !STEP_KEYS.includes(key))
  if (unknownKey) return `${label} has unknown key "${unknownKey}"`
  if (step.say !== undefined && typeof step.say !== 'object') return `${label} "say" must be an object per language`
  return null
}

const isValidPageZoom = (zoom) =>
  zoom === undefined || (typeof zoom === 'number' && zoom >= PAGE_ZOOM.min && zoom <= PAGE_ZOOM.max)

export const validateTutorial = (tutorial, name) => {
  if (!DEVICES[tutorial.device]) {
    throw new Error(`Tutorial "${name}": "device" must be one of ${Object.keys(DEVICES).join(', ')}.`)
  }
  if (!Array.isArray(tutorial.steps) || tutorial.steps.length === 0) {
    throw new Error(`Tutorial "${name}": "steps" must be a non-empty array.`)
  }
  if (!isValidPageZoom(tutorial.pageZoom)) {
    throw new Error(`Tutorial "${name}": "pageZoom" must be a number from ${PAGE_ZOOM.min} to ${PAGE_ZOOM.max}, e.g. 1.5 for 150%.`)
  }
  const seenIds = new Set()
  for (const [index, step] of tutorial.steps.entries()) {
    const error = findStepError(step, index, seenIds)
    if (error) throw new Error(`Tutorial "${name}", ${error}.`)
    seenIds.add(step.id)
  }
  return tutorial
}

export const loadTutorial = async (input) => {
  const name = tutorialNameFrom(input)
  const tutorial = await readJsonFile(tutorialPath(name), `Tutorial "${name}"`)
  return { name, tutorial: validateTutorial(tutorial, name) }
}

const resolveLang = (lang, config) => {
  const resolved = lang ?? config.languages[0]
  if (config.languages.includes(resolved)) return resolved
  throw new Error(`Language "${resolved}" is not in config.json "languages" (${config.languages.join(', ')}).`)
}

export const loadJob = async (args) => {
  const config = await loadConfig()
  const { name, tutorial } = await loadTutorial(args.tutorial)
  return {
    command: args.command,
    name,
    lang: resolveLang(args.lang, config),
    frame: args.frame ?? config.frame ?? FRAME_NONE,
    ratio: args.ratio,
    dry: args.dry,
    device: tutorial.device,
    pageZoom: tutorial.pageZoom ?? PAGE_ZOOM.default,
    login: tutorial.login === true,
    fps: config.fps,
    cursor: config.cursor,
    brand: config.brand,
    font: config.font,
    effects: { ...config.effects, ...tutorial.effects },
    steps: tutorial.steps,
  }
}
