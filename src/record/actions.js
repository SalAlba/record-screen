import { resolve } from 'node:path'
import { ROOT, TYPING } from '../constants.js'
import { isTouchDevice } from './device.js'
import { dragBetween, pointAt, pressAt } from './pointer.js'
import { scrollPage } from './scroll.js'
import { boxOf, getActionName, unionBox } from './targets.js'

export { getActionName }

const openUrl = async (ctx, url) => {
  await ctx.page.goto(url)
  return null
}

const clickTarget = async (ctx, selector) => {
  const box = await boxOf(ctx.page, selector)
  await pressAt(ctx, box)
  return box
}

const typeText = async (ctx, text) => {
  for (const character of text) {
    await ctx.page.keyboard.type(character)
    ctx.markKey()
    await ctx.page.waitForTimeout(TYPING.delayMs)
  }
}

const fillTarget = async (ctx, [selector, text]) => {
  const box = await clickTarget(ctx, selector)
  await ctx.page.locator(selector).first().fill('')
  await typeText(ctx, String(text))
  return box
}

const selectOption = async (ctx, [selector, value]) => {
  const box = await boxOf(ctx.page, selector)
  await pressAt(ctx, box)
  await ctx.page.locator(selector).first().selectOption(String(value))
  return box
}

const hoverTarget = async (ctx, selector) => {
  if (isTouchDevice(ctx.job)) throw new Error('hover is not available on mobile tutorials. Use click or remove the step.')
  const box = await boxOf(ctx.page, selector)
  await pointAt(ctx, box)
  return box
}

const pressKey = async (ctx, key) => {
  ctx.markKey()
  await ctx.page.keyboard.press(key)
  return null
}

const dragTarget = async (ctx, [from, to]) => {
  const fromBox = await boxOf(ctx.page, from)
  const toBox = await boxOf(ctx.page, to)
  await dragBetween(ctx, fromBox, toBox)
  return unionBox(fromBox, toBox)
}

const uploadFile = async (ctx, [selector, file]) => {
  const locator = ctx.page.locator(selector).first()
  await locator.setInputFiles(resolve(ROOT, file))
  return locator.boundingBox()
}

const waitFor = async (ctx, value) => {
  if (typeof value === 'string') return boxOf(ctx.page, value)
  await ctx.page.waitForTimeout(value)
  return null
}

const HANDLERS = {
  goto: openUrl, click: clickTarget, fill: fillTarget, select: selectOption, hover: hoverTarget,
  press: pressKey, scroll: scrollPage, drag: dragTarget, upload: uploadFile, wait: waitFor,
}

export const runAction = async (ctx, step) => {
  const action = getActionName(step)
  const box = await HANDLERS[action](ctx, step[action])
  return { box: box ?? null }
}
