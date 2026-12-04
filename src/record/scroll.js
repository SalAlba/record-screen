import { SCROLL } from '../constants.js'

const scrollPixels = (top) => {
  const isScrollable = (element) =>
    element.scrollHeight > element.clientHeight &&
    (element === document.scrollingElement || ['auto', 'scroll'].includes(getComputedStyle(element).overflowY))
  const scroller = [document.scrollingElement, ...document.querySelectorAll('*')].find(isScrollable)
  scroller?.scrollBy({ top, behavior: 'smooth' })
}

const scrollElementIntoView = (element) => element.scrollIntoView({ behavior: 'smooth', block: 'center' })

export const scrollPage = async (ctx, value) => {
  const isPixels = typeof value === 'number'
  const locator = isPixels ? null : ctx.page.locator(value).first()
  if (isPixels) await ctx.page.evaluate(scrollPixels, value)
  if (locator) await locator.evaluate(scrollElementIntoView)
  await ctx.page.waitForTimeout(SCROLL.durationMs)
  return locator ? locator.boundingBox() : null
}
