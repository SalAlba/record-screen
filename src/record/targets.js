import { STEP_ACTIONS } from '../constants.js'

const UNTARGETED_ACTIONS = ['goto', 'press']

export const getActionName = (step) => STEP_ACTIONS.find((action) => step[action] !== undefined)

export const targetSelectorOf = (step) => {
  const action = getActionName(step)
  if (UNTARGETED_ACTIONS.includes(action)) return null
  const value = Array.isArray(step[action]) ? step[action][0] : step[action]
  return typeof value === 'string' ? value : null
}

export const locateVisible = async (page, selector) => {
  const locator = page.locator(selector).first()
  await locator.waitFor({ state: 'visible' })
  await locator.scrollIntoViewIfNeeded()
  return locator
}

export const boxOf = async (page, selector) => {
  const locator = await locateVisible(page, selector)
  return locator.boundingBox()
}

export const unionBox = (first, second) => {
  const x = Math.min(first.x, second.x)
  const y = Math.min(first.y, second.y)
  const right = Math.max(first.x + first.width, second.x + second.width)
  const bottom = Math.max(first.y + first.height, second.y + second.height)
  return { x, y, width: right - x, height: bottom - y }
}
