import { readFile } from 'node:fs/promises'
import { PNG } from 'pngjs'
import { SCREEN_DETECT } from '../constants.js'

const ALPHA_OFFSET = 3
const CHANNELS = 4

const isTransparent = (png, index) => png.data[index * CHANNELS + ALPHA_OFFSET] <= SCREEN_DETECT.alphaThreshold

const neighboursOf = (index, width, height) => {
  const x = index % width
  const y = Math.floor(index / width)
  const list = []
  if (x > 0) list.push(index - 1)
  if (x < width - 1) list.push(index + 1)
  if (y > 0) list.push(index - width)
  if (y < height - 1) list.push(index + width)
  return list
}

const fillRegion = (png, start, visited, queue) => {
  const { width, height } = png
  const region = { minX: width, minY: height, maxX: 0, maxY: 0, size: 0, touchesBorder: false }
  let head = 0
  let tail = 0
  queue[tail++] = start
  visited[start] = 1
  while (head < tail) {
    const index = queue[head++]
    const x = index % width
    const y = Math.floor(index / width)
    region.size += 1
    region.minX = Math.min(region.minX, x)
    region.minY = Math.min(region.minY, y)
    region.maxX = Math.max(region.maxX, x)
    region.maxY = Math.max(region.maxY, y)
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) region.touchesBorder = true
    for (const next of neighboursOf(index, width, height)) {
      if (visited[next] || !isTransparent(png, next)) continue
      visited[next] = 1
      queue[tail++] = next
    }
  }
  return region
}

const findLargestInnerRegion = (png) => {
  const total = png.width * png.height
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  let best = null
  for (let index = 0; index < total; index += 1) {
    if (visited[index] || !isTransparent(png, index)) continue
    const region = fillRegion(png, index, visited, queue)
    if (region.touchesBorder) continue
    if (!best || region.size > best.size) best = region
  }
  return best
}

export const detectScreen = async (pngPath) => {
  const png = PNG.sync.read(await readFile(pngPath))
  const region = findLargestInnerRegion(png)
  if (!region) {
    throw new Error(`No transparent screen area found in ${pngPath}. Make the screen transparent or set "screen" to { x, y, width, height, radius } in frame.json.`)
  }
  return {
    x: region.minX,
    y: region.minY,
    width: region.maxX - region.minX + 1,
    height: region.maxY - region.minY + 1,
    radius: 0,
  }
}
