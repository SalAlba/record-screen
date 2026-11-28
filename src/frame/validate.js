const SAFE_COLOR = /^[#\w\s(),.%-]+$/
const BACKGROUND_TYPES = ['color', 'gradient', 'image']
const SCREEN_KEYS = ['x', 'y', 'width', 'height']

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)
const isSafeColor = (value) => typeof value === 'string' && SAFE_COLOR.test(value)

const backgroundError = (background) => {
  if (!background || typeof background !== 'object') return '"background" must be an object'
  if (!BACKGROUND_TYPES.includes(background.type)) return `"background.type" must be one of ${BACKGROUND_TYPES.join(', ')}`
  if (background.type === 'color' && !isSafeColor(background.value)) return '"background.value" must be a CSS colour'
  if (background.type === 'image' && typeof background.src !== 'string') return '"background.src" must be a file path'
  if (background.type !== 'gradient') return null
  if (!Array.isArray(background.colors) || !background.colors.every(isSafeColor)) return '"background.colors" must be a list of CSS colours'
  if (background.angle !== undefined && !isNumber(background.angle)) return '"background.angle" must be a number'
  return null
}

const screenError = (screen) => {
  if (screen === 'auto') return null
  const valid = screen && typeof screen === 'object' && SCREEN_KEYS.every((key) => isNumber(screen[key]))
  if (valid && (screen.radius === undefined || isNumber(screen.radius))) return null
  return '"screen" must be "auto" or { x, y, width, height, radius }'
}

const findFrameError = (frame) => {
  if (!isNumber(frame.padding) || frame.padding < 0) return '"padding" must be a number of 0 or more'
  if (!isNumber(frame.radius) || frame.radius < 0) return '"radius" must be a number of 0 or more'
  if (typeof frame.url !== 'undefined' && typeof frame.url !== 'string') return '"url" must be text'
  return backgroundError(frame.background) ?? (frame.image ? screenError(frame.screen) : null)
}

export const validateFrame = (name, frame) => {
  const error = findFrameError(frame)
  if (error) throw new Error(`Frame "${name}": ${error}. Check frame.json.`)
  return frame
}
