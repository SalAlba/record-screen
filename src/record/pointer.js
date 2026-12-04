import { centerOf, moveCursor } from './cursor.js'
import { isTouchDevice } from './device.js'
import { showTouchDot } from './overlay.js'

export const pointAt = async (ctx, box) => {
  const target = centerOf(box)
  if (isTouchDevice(ctx.job)) return target
  ctx.cursor = await moveCursor(ctx.page, ctx.cursor, target)
  return target
}

export const pressAt = async (ctx, box) => {
  const target = await pointAt(ctx, box)
  ctx.markClick()
  if (isTouchDevice(ctx.job)) return ctx.page.touchscreen.tap(target.x, target.y)
  await ctx.page.mouse.click(target.x, target.y)
}

export const dragBetween = async (ctx, fromBox, toBox) => {
  const from = await pointAt(ctx, fromBox)
  if (isTouchDevice(ctx.job)) await showTouchDot(ctx.page, from)
  ctx.markClick()
  await ctx.page.mouse.move(from.x, from.y)
  await ctx.page.mouse.down()
  const to = await moveCursor(ctx.page, from, centerOf(toBox))
  await ctx.page.mouse.up()
  if (!isTouchDevice(ctx.job)) ctx.cursor = to
}

export const restoreCursor = async (ctx) => {
  if (isTouchDevice(ctx.job)) return
  await ctx.page.mouse.move(ctx.cursor.x, ctx.cursor.y)
}
