export const STEP_ACTIONS = ['goto', 'click', 'fill', 'select', 'hover', 'press', 'scroll', 'drag', 'upload', 'wait']
export const STEP_MODIFIERS = ['waitFor', 'pause', 'zoom', 'blur']

export const ACTION_TIMEOUT_MS = 15000
export const PAGE_ZOOM = { default: 1, min: 0.5, max: 3 }
export const CAPTURE = { format: 'jpeg', quality: 90, everyNthFrame: 1 }
export const CURSOR = { moveMs: 600, moveSteps: 30, size: 28, touchDotSize: 44, rippleMs: 450 }
export const TYPING = { delayMs: 70 }
export const SCROLL = { durationMs: 800 }
export const BLUR = { amountPx: 8 }
export const HIGHLIGHT = { paddingPx: 6, widthPx: 3 }

export const MS_PER_SECOND = 1000
export const FRAME_IMAGE_EXTENSION = '.jpg'

export const OVERLAY_STYLE = {
  zIndex: '2147483647',
  cursorFill: '#000000',
  cursorStroke: '#ffffff',
  cursorStrokeWidth: '1.5',
  cursorPath: 'M1 1 L1 19 L6 14.5 L9.5 22 L12.5 20.7 L9 13.5 L15.5 13.5 Z',
  cursorViewBox: '0 0 24 24',
  touchOpacity: '0.45',
  rippleStartScale: 0.2,
}
