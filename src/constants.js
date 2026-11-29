import { fileURLToPath } from 'node:url'

export * from './constants/record.js'
export * from './constants/edit.js'
export * from './constants/frame.js'
export * from './constants/inspect.js'

const env = process.env

export const ROOT = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '')

export const PATHS = {
  config: `${ROOT}/config.json`,
  tutorials: `${ROOT}/tutorials`,
  audio: `${ROOT}/audio`,
  frames: `${ROOT}/frames`,
  sfx: `${ROOT}/sfx`,
  ttsCache: `${ROOT}/.cache/tts`,
  build: `${ROOT}/build`,
  output: `${ROOT}/output`,
  inspect: `${ROOT}/build/inspect`,
  auth: `${ROOT}/auth.json`,
}

export const BUILD_FILES = {
  frames: 'frames',
  frameList: 'frames.txt',
  raw: 'raw.mp4',
  timeline: 'timeline.json',
  edited: 'edited.mp4',
  graph: 'graph.txt',
  subtitles: 'subtitles.ass',
  error: 'error.png',
  frameGraph: 'frame-graph.txt',
  frameBackground: 'frame-background.png',
  frameShadow: 'frame-shadow.png',
  frameChrome: 'frame-chrome.png',
  frameMask: 'frame-mask.png',
  frameImage: 'frame-image.png',
}

export const FILE_EXTENSIONS = { tutorial: '.json', audio: '.mp3', video: '.mp4', frameConfig: 'frame.json', data: '.json', screenshot: '.png' }
export const SFX_FILES = { type: 'type.wav', click: 'click.wav' }

export const COMMANDS = ['make', 'record', 'edit', 'frame', 'login', 'inspect']
export const STAGES = ['record', 'edit', 'frame']

export const FRAME_NONE = 'none'
export const DEFAULT_RATIO = '16:9'

export const RATIOS = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
}

export const DEFAULT_DEVICE = 'desktop'
export const DEVICES = {
  desktop: { viewport: { width: 1920, height: 1080 }, touch: false },
  mobile: { profile: 'iPhone 14 Pro', touch: true },
}

export const HEADLESS = true
export const STEP_TIMING = { voicePaddingMs: 600, silentStepMs: 400 }
export const SESSION_MAX_AGE_MS = 50 * 60 * 1000

export const LOGIN = {
  url: env.LOGIN_URL ?? '',
  email: env.LOGIN_EMAIL ?? '',
  password: env.LOGIN_PASSWORD ?? '',
  emailSelector: env.LOGIN_EMAIL_SELECTOR ?? 'input[type=email]',
  passwordSelector: env.LOGIN_PASSWORD_SELECTOR ?? 'input[type=password]',
  submitSelector: env.LOGIN_SUBMIT_SELECTOR ?? 'button[type=submit]',
}

export const ELEVENLABS = {
  apiUrl: 'https://api.elevenlabs.io/v1/text-to-speech',
  apiKey: env.ELEVENLABS_API_KEY ?? '',
  model: env.ELEVENLABS_MODEL ?? 'eleven_v3',
  tagModel: 'eleven_v3',
  voices: { ar: env.ELEVENLABS_VOICE_AR ?? '', pl: env.ELEVENLABS_VOICE_PL ?? '', en: env.ELEVENLABS_VOICE_EN ?? '' },
}

export const FFMPEG = { bin: 'ffmpeg', probe: 'ffprobe', preset: 'veryfast', errorTailLines: 20 }
export const VIDEO = { codec: 'libx264', pixelFormat: 'yuv420p', crf: 18, audioCodec: 'aac', audioBitrate: '192k' }
