import { INSPECT } from '../constants.js'
import { describeElement } from './describe.js'

const matchIndex = async (page, selector, handle) => {
  try {
    return await page.locator(selector).evaluateAll((nodes, target) => nodes.indexOf(target), handle)
  } catch {
    return -1
  }
}

const pickSelector = async (page, candidates, handle) => {
  const indexed = []
  for (const selector of candidates) {
    const index = await matchIndex(page, selector, handle)
    if (index === 0) return selector
    if (index > 0) indexed.push(`${selector} >> nth=${index}`)
  }
  return indexed[0] ?? null
}

const roundBox = ({ x, y, width, height }) => ({
  x: Math.round(x),
  y: Math.round(y),
  width: Math.round(width),
  height: Math.round(height),
})

const toElement = async (page, handle) => {
  if (!(await handle.isVisible())) return null
  const box = await handle.boundingBox()
  if (!box) return null
  const { tag, text, candidates } = await handle.evaluate(describeElement, INSPECT.maxTextLength)
  const selector = (await pickSelector(page, candidates, handle)) ?? (await pickSelector(page, [tag], handle))
  if (!selector) return null
  return { tag, text, selector, box: roundBox(box) }
}

export const collectElements = async (page) => {
  const elements = []
  for (const handle of await page.$$(INSPECT.elements)) {
    const element = await toElement(page, handle)
    if (element) elements.push(element)
  }
  return elements
}
