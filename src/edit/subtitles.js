import { writeFile } from 'node:fs/promises'
import { stripTags } from '../audio/tags.js'
import { SUBTITLES } from '../constants.js'
import { buildDir, buildPath, ensureDir } from '../utils/files.js'

const RTL_PATTERN = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/
const RTL_EMBED_START = '\u202B'
const RTL_EMBED_END = '\u202C'

const toAssTime = (seconds) => {
  const centiseconds = Math.round(Math.max(0, seconds) * 100)
  const hours = Math.floor(centiseconds / 360000)
  const minutes = Math.floor(centiseconds / 6000) % 60
  const secs = Math.floor(centiseconds / 100) % 60
  const pad = (value) => String(value).padStart(2, '0')
  return `${hours}:${pad(minutes)}:${pad(secs)}.${pad(centiseconds % 100)}`
}

const toAssColor = (hex) => {
  const digits = hex.replace('#', '')
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  const [red, green, blue] = full.match(/../g)
  return `&H00${blue}${green}${red}`.toUpperCase()
}

const cleanText = (text) => stripTags(text).replace(/[{}\\]/g, '').replace(/\s+/g, ' ').trim()

const wrapWords = (text) =>
  text.split(' ').reduce((lines, word) => {
    const last = lines.at(-1)
    if (last === undefined) return [word]
    if (`${last} ${word}`.length > SUBTITLES.maxCharsPerLine) return [...lines, word]
    return [...lines.slice(0, -1), `${last} ${word}`]
  }, [])

const orientLine = (line) => (RTL_PATTERN.test(line) ? `${RTL_EMBED_START}${line}${RTL_EMBED_END}` : line)

const formatText = (text) => wrapWords(text).map(orientLine).join('\\N')

const buildHeader = (timeline, job) => {
  const { width, height } = timeline.viewport
  const colors = `${SUBTITLES.textColor},${SUBTITLES.textColor},${toAssColor(job.brand)},${SUBTITLES.backColor}`
  const margins = `${SUBTITLES.marginH},${SUBTITLES.marginH},${SUBTITLES.marginV}`
  return [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    `WrapStyle: ${SUBTITLES.wrapStyle}`,
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${job.font},${SUBTITLES.fontSize},${colors},0,0,0,0,100,100,0,0,1,${SUBTITLES.outline},0,${SUBTITLES.alignment},${margins},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ]
}

const stepEnd = (step) => Math.max(step.end, step.start + (step.audioDuration ?? 0))

const buildEvent = (step) =>
  `Dialogue: 0,${toAssTime(step.start)},${toAssTime(stepEnd(step))},Default,,0,0,0,,${formatText(cleanText(step.text))}`

export const writeSubtitles = async (timeline, job) => {
  const steps = timeline.steps.filter((step) => step.text && cleanText(step.text))
  if (steps.length === 0) return null
  const path = buildPath(job.name, job.lang, 'subtitles')
  await ensureDir(buildDir(job.name, job.lang))
  const lines = [...buildHeader(timeline, job), ...steps.map(buildEvent), '']
  await writeFile(path, lines.join('\n'))
  return path
}
