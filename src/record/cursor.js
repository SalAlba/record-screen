import { CURSOR } from '../constants.js'

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

const pointBetween = (from, to, t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t })

export const centerOf = (box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })

export const moveCursor = async (page, from, to) => {
  const stepMs = CURSOR.moveMs / CURSOR.moveSteps
  const progress = Array.from({ length: CURSOR.moveSteps }, (_, index) => (index + 1) / CURSOR.moveSteps)
  for (const t of progress) {
    const point = pointBetween(from, to, easeInOut(t))
    await page.mouse.move(point.x, point.y)
    await page.waitForTimeout(stepMs)
  }
  return to
}
