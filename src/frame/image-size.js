import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { PNG } from 'pngjs'

const readPngSize = async (path) => {
  const { width, height } = PNG.sync.read(await readFile(path))
  return { width, height }
}

const readSvgAttribute = (svgTag, name) => {
  const match = svgTag.match(new RegExp(`\\s${name}="([\\d.]+)(px)?"`))
  return match ? Number.parseFloat(match[1]) : null
}

const readSvgSize = async (path) => {
  const svgTag = (await readFile(path, 'utf8')).match(/<svg[^>]*>/)?.[0] ?? ''
  const width = readSvgAttribute(svgTag, 'width')
  const height = readSvgAttribute(svgTag, 'height')
  if (width && height) return { width, height }
  const viewBox = svgTag.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number) ?? []
  const [, , boxWidth, boxHeight] = viewBox
  if (boxWidth && boxHeight) return { width: boxWidth, height: boxHeight }
  throw new Error(`Could not read the size of ${path}. Add width and height or a viewBox to the <svg> tag.`)
}

export const isSvg = (path) => extname(path).toLowerCase() === '.svg'

export const readImageSize = async (path) => (isSvg(path) ? readSvgSize(path) : readPngSize(path))
