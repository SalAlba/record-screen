import { SHADOW } from '../constants.js'
import { shootHtml } from './html-shot.js'

export const renderMask = async (size, radius, path) => {
  const body = `<div style="width:100%;height:100%;background:#000"><div style="width:100%;height:100%;border-radius:${radius}px;background:#fff"></div></div>`
  return shootHtml(body, size, path)
}

export const renderShadow = async (canvas, box, radius, path) => {
  const shadow = `0 ${SHADOW.offsetYPx}px ${SHADOW.blurPx}px rgba(0,0,0,${SHADOW.opacity})`
  const position = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px`
  const body = `<div style="${position};border-radius:${radius}px;box-shadow:${shadow}"></div>`
  return shootHtml(body, canvas, path)
}
