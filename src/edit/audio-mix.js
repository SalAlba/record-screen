import { EDIT_LABELS, MIX, SFX_FILES } from '../constants.js'
import { quotePath } from '../utils/ffmpeg.js'
import { fileExists, sfxPath } from '../utils/files.js'
import { logWarn } from '../utils/log.js'

const toMs = (seconds) => Math.round(seconds * 1000)

const existingVoiceSteps = (timeline) =>
  timeline.steps.filter((step) => {
    if (!step.audio) return false
    if (fileExists(step.audio)) return true
    logWarn(`edit: voice clip for step "${step.id}" not found at ${step.audio}. Step stays silent.`)
    return false
  })

const voiceSource = (step) => ({ path: step.audio, times: [step.start], volume: MIX.voiceVolume })

const sfxSource = (enabled, name, times, volume) => {
  if (!enabled || times.length === 0) return null
  const path = sfxPath(name)
  if (fileExists(path)) return { path, times, volume }
  logWarn(`edit: sound file ${path} not found. Add it to sfx/ or turn the effect off.`)
  return null
}

const collectSources = (timeline, effects) => {
  const voices = existingVoiceSteps(timeline).map(voiceSource)
  const typing = sfxSource(effects.typingSound, SFX_FILES.type, timeline.keys ?? [], MIX.typeVolume)
  const clicks = sfxSource(effects.clickSound, SFX_FILES.click, timeline.clicks ?? [], MIX.clickVolume)
  return [...voices, typing, clicks].filter(Boolean)
}

const sourceFilters = (source, inputIndex) => {
  const splitPads = source.times.map((_, index) => `[s${inputIndex}t${index}]`)
  const outputs = source.times.map((_, index) => `[m${inputIndex}t${index}]`)
  const split = `[${inputIndex}:a]volume=${source.volume},asplit=${splitPads.length}${splitPads.join('')}`
  const delays = source.times.map((time, index) => `${splitPads[index]}adelay=${toMs(time)}:all=1${outputs[index]}`)
  return { filters: [split, ...delays], outputs }
}

const mixFilter = (outputs, duration) =>
  `${outputs.join('')}amix=inputs=${outputs.length}:normalize=0:dropout_transition=0,apad,atrim=duration=${duration}${EDIT_LABELS.audio}`

export const buildAudioMix = (timeline, effects) => {
  const sources = collectSources(timeline, effects)
  if (sources.length === 0) return null
  const parts = sources.map((source, index) => sourceFilters(source, index + 1))
  const outputs = parts.flatMap((part) => part.outputs)
  return {
    inputs: sources.map((source) => quotePath(source.path)),
    filter: [...parts.flatMap((part) => part.filters), mixFilter(outputs, timeline.duration)].join(';\n'),
    label: EDIT_LABELS.audio,
  }
}
