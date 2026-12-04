import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { CHROME, DEVICES } from '../constants.js'
import { chromeHeightFor } from './layout.js'
import { shootHtml } from './html-shot.js'

const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' }

const toDataUrl = async (path) => {
  const type = IMAGE_TYPES[extname(path).toLowerCase()]
  if (!type) throw new Error(`Unsupported image ${path}. Use PNG, JPG or SVG.`)
  const data = await readFile(path)
  return `data:${type};base64,${data.toString('base64')}`
}

const escapeHtml = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const gradientCss = ({ colors, angle }) => {
  const parts = angle === undefined ? colors : [`${angle}deg`, ...colors]
  return `linear-gradient(${parts.join(', ')})`
}

const backgroundCss = async (background) => {
  if (background.type === 'color') return background.value
  if (background.type === 'gradient') return gradientCss(background)
  if (background.type === 'image') return `url('${await toDataUrl(background.src)}') center / cover no-repeat`
  throw new Error(`Unknown background type "${background.type}". Use color, gradient or image.`)
}

export const renderBackground = async (frame, canvas, path) => {
  const css = await backgroundCss(frame.background)
  const body = `<div style="width:100%;height:100%;background:${css}"></div>`
  return shootHtml(body, canvas, path)
}

const chromeBody = (frame, width, height) => {
  const unit = width / DEVICES.desktop.viewport.width
  const px = (value) => `${value * unit}px`
  const dot = (color) =>
    `<span style="width:${px(CHROME.dotSize)};height:${px(CHROME.dotSize)};margin-right:${px(CHROME.dotSize / 2)};border-radius:50%;background:${color}"></span>`
  const pillHeight = CHROME.height - CHROME.dotSize * 2
  const pill = `<div style="flex:1;height:${px(pillHeight)};margin:0 ${px(CHROME.dotSize)};padding:0 ${px(CHROME.dotSize)};border-radius:${px(pillHeight / 2)};background:${CHROME.urlBarColor};color:${CHROME.textColor};font:${px(CHROME.fontSize)} system-ui,sans-serif;display:flex;align-items:center;white-space:nowrap;overflow:hidden">${escapeHtml(frame.url ?? '')}</div>`
  const radius = `${frame.radius}px ${frame.radius}px 0 0`
  return `<div style="box-sizing:border-box;width:${width}px;height:${height}px;padding:0 ${px(CHROME.dotSize)};display:flex;align-items:center;background:${CHROME.color};border-radius:${radius}">${CHROME.dotColors.map(dot).join('')}${pill}</div>`
}

export const renderChrome = async (frame, width, path) => {
  const height = chromeHeightFor(width)
  return shootHtml(chromeBody(frame, width, height), { width, height }, path)
}

export const renderSvg = async (svgPath, size, path) => {
  const body = `<img src="${await toDataUrl(svgPath)}" style="display:block;width:${size.width}px;height:${size.height}px">`
  return shootHtml(body, size, path)
}
