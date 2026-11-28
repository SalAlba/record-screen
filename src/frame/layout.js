import { CHROME, DEVICES } from '../constants.js'

const toEven = (value) => Math.floor(value / 2) * 2
const toEvenUp = (value) => Math.ceil(value / 2) * 2

const centerOffset = (outer, inner) => toEven((outer - inner) / 2)

export const chromeHeightFor = (width) => toEven((CHROME.height * width) / DEVICES.desktop.viewport.width)

export const contentBox = ({ video, chrome }) => {
  if (!chrome) return video
  return { x: chrome.x, y: chrome.y, width: video.width, height: chrome.height + video.height }
}

const availableArea = (canvas, padding) => {
  const area = { width: canvas.width - padding * 2, height: canvas.height - padding * 2 }
  if (area.width > 0 && area.height > 0) return area
  throw new Error(`Frame padding ${padding} leaves no room on a ${canvas.width}x${canvas.height} canvas. Use a smaller "padding".`)
}

const screenRect = (image, screen, scale) => {
  const x = image.x + toEven(screen.x * scale)
  const y = image.y + toEven(screen.y * scale)
  const right = image.x + toEvenUp((screen.x + screen.width) * scale)
  const bottom = image.y + toEvenUp((screen.y + screen.height) * scale)
  return { x, y, width: right - x, height: bottom - y }
}

const layoutWithImage = ({ canvas, frame, screen }) => {
  const area = availableArea(canvas, frame.padding)
  const natural = frame.imageSize
  const scale = Math.min(area.width / natural.width, area.height / natural.height)
  const width = toEven(natural.width * scale)
  const height = toEven(natural.height * scale)
  const image = { x: centerOffset(canvas.width, width), y: centerOffset(canvas.height, height), width, height }
  return { canvas, video: screenRect(image, screen, scale), chrome: null, image }
}

const layoutWithChrome = ({ canvas, video, frame }) => {
  const area = availableArea(canvas, frame.padding)
  const hasChrome = frame.chrome === 'browser'
  const chromeRatio = hasChrome ? CHROME.height / DEVICES.desktop.viewport.width : 0
  const contentHeight = video.height + video.width * chromeRatio
  const scale = Math.min(area.width / video.width, area.height / contentHeight)
  const width = toEven(video.width * scale)
  const height = toEven(video.height * scale)
  const chromeHeight = hasChrome ? chromeHeightFor(width) : 0
  const x = centerOffset(canvas.width, width)
  const y = centerOffset(canvas.height, height + chromeHeight)
  const chrome = hasChrome ? { x, y, width, height: chromeHeight } : null
  return { canvas, video: { x, y: y + chromeHeight, width, height }, chrome, image: null }
}

export const computeLayout = ({ canvas, video, frame, screen }) => {
  if (frame.image) return layoutWithImage({ canvas, frame, screen })
  return layoutWithChrome({ canvas, video, frame })
}
