import { VIDEO } from '../constants.js'
import { quotePath } from '../utils/ffmpeg.js'
import { contentBox } from './layout.js'

const STILL_ORDER = ['background', 'shadow', 'chrome', 'mask', 'image']

const stillInput = (key, path, fps) =>
  key === 'background' ? ['-loop', '1', '-framerate', fps, '-i', quotePath(path)] : ['-i', quotePath(path)]

export const buildInputs = (edited, assets, fps) => {
  const keys = STILL_ORDER.filter((key) => assets[key])
  const args = ['-i', quotePath(edited), ...keys.flatMap((key) => stillInput(key, assets[key], fps))]
  const labels = Object.fromEntries(keys.map((key, index) => [key, `[${index + 1}:v]`]))
  return { args, labels }
}


const scaleVideo = ({ width, height }) =>
  `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1[vid]`

const addChrome = (state, layout, labels) => {
  if (!labels.chrome) return state
  const { video, chrome } = layout
  return {
    label: '[content]',
    parts: [
      ...state.parts,
      `${state.label}pad=${video.width}:${video.height + chrome.height}:0:${chrome.height}[padded]`,
      `[padded]${labels.chrome}overlay=0:0[content]`,
    ],
  }
}

const addMask = (state, labels) => {
  if (!labels.mask) return state
  const parts = [`${labels.mask}format=gray[mask]`, `${state.label}format=rgba[opaque]`, '[opaque][mask]alphamerge[shaped]']
  return { label: '[shaped]', parts: [...state.parts, ...parts] }
}

const addBackground = (state, layout, labels) => {
  const box = contentBox(layout)
  const shadowParts = labels.shadow ? [`${labels.background}${labels.shadow}overlay=0:0[shadowed]`] : []
  const base = labels.shadow ? '[shadowed]' : labels.background
  const composed = `${base}${state.label}overlay=${box.x}:${box.y}:shortest=1[composed]`
  return { label: '[composed]', parts: [...state.parts, ...shadowParts, composed] }
}

const addImage = (state, layout, labels) => {
  if (!labels.image) return state
  const { image } = layout
  const parts = [`${labels.image}scale=${image.width}:${image.height}[overlay]`, `${state.label}[overlay]overlay=${image.x}:${image.y}[framed]`]
  return { label: '[framed]', parts: [...state.parts, ...parts] }
}

export const buildFilter = (layout, labels) => {
  const start = { label: '[vid]', parts: [scaleVideo(layout.video)] }
  const withChrome = addChrome(start, layout, labels)
  const shaped = addMask(withChrome, labels)
  const composed = addBackground(shaped, layout, labels)
  const framed = addImage(composed, layout, labels)
  return [...framed.parts, `${framed.label}format=${VIDEO.pixelFormat}[out]`].join(';\n')
}
