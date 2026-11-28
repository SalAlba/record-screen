export const STEP_ACTIONS = ['goto', 'click', 'fill', 'select', 'hover', 'press', 'scroll', 'drag', 'upload', 'wait']
export const STEP_MODIFIERS = ['waitFor', 'pause', 'zoom', 'blur']

export const ACTION_TIMEOUT_MS = 15000
export const CAPTURE = { format: 'jpeg', quality: 90, everyNthFrame: 1 }
export const CURSOR = { moveMs: 600, moveSteps: 30, size: 28, touchDotSize: 44, rippleMs: 450 }
export const TYPING = { delayMs: 70 }
export const SCROLL = { durationMs: 800 }
export const BLUR = { amountPx: 8 }
export const HIGHLIGHT = { paddingPx: 6, widthPx: 3 }
