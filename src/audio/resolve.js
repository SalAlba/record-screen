import { rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { ELEVENLABS } from '../constants.js'
import { probeDuration } from '../utils/ffmpeg.js'
import { audioPath, ensureDir, fileExists, hashText, ttsCachePath } from '../utils/files.js'
import { logStep, logWarn } from '../utils/log.js'
import { synthesizeSpeech } from './elevenlabs.js'
import { textForModel } from './tags.js'

const silentClip = () => ({ path: null, duration: 0 })

const clipFrom = async (path, job, step) => {
  try {
    return { path, duration: await probeDuration(path) }
  } catch {
    throw new Error(`Audio file for step "${step.id}" (${job.lang}) is unreadable: ${path}. Replace or delete it.`)
  }
}

const fetchToCache = async (request, cachePath) => {
  const audio = await synthesizeSpeech(request)
  await ensureDir(dirname(cachePath))
  await writeFile(cachePath, audio)
  try {
    return { path: cachePath, duration: await probeDuration(cachePath) }
  } catch (error) {
    await rm(cachePath, { force: true })
    throw error
  }
}

const missingAudioMessage = (job, step) =>
  `No audio for step "${step.id}" (${job.lang}). Add ${audioPath(job.name, job.lang, step.id)} ` +
  `or set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_${job.lang.toUpperCase()} in .env.`

const generateClip = async (job, step, request, cachePath) => {
  if (!ELEVENLABS.apiKey || !request.voiceId) {
    logWarn(missingAudioMessage(job, step))
    return silentClip()
  }
  try {
    logStep(step.id, 'generating voice with ElevenLabs')
    return await fetchToCache(request, cachePath)
  } catch (error) {
    logWarn(`ElevenLabs failed for step "${step.id}" (${job.lang}), using silence. Check the API key, voice id and plan. ${error.message}`)
    return silentClip()
  }
}

export const resolveStepAudio = async (job, step) => {
  const text = step.say?.[job.lang]
  if (!text) return silentClip()
  const localPath = audioPath(job.name, job.lang, step.id)
  if (fileExists(localPath)) return clipFrom(localPath, job, step)
  const model = ELEVENLABS.model
  const voiceId = ELEVENLABS.voices[job.lang] ?? ''
  const request = { text: textForModel(text, model), voiceId, model }
  if (!request.text) return silentClip()
  const cachePath = ttsCachePath(hashText(JSON.stringify([request.text, voiceId, model])))
  if (fileExists(cachePath)) return clipFrom(cachePath, job, step)
  return generateClip(job, step, request, cachePath)
}

export const resolveAudio = async (job) => {
  const clips = {}
  for (const step of job.steps) clips[step.id] = await resolveStepAudio(job, step)
  return clips
}
