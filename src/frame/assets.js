import { buildPath } from '../utils/files.js'
import { contentBox } from './layout.js'
import { isSvg } from './image-size.js'
import { renderMask, renderShadow } from './mask.js'
import { renderBackground, renderChrome, renderSvg } from './render.js'

export const framePaths = (job) => {
  const file = (key) => buildPath(job.name, job.lang, key)
  return {
    background: file('frameBackground'),
    shadow: file('frameShadow'),
    chrome: file('frameChrome'),
    mask: file('frameMask'),
    image: file('frameImage'),
    graph: file('frameGraph'),
  }
}

const imageAsset = async (frame, box, path) => {
  if (!isSvg(frame.image)) return frame.image
  return renderSvg(frame.image, { width: box.width, height: box.height }, path)
}

export const renderAssets = async (frame, layout, radius, paths) => {
  const box = contentBox(layout)
  const size = { width: box.width, height: box.height }
  const hasShadow = frame.shadow && !frame.image
  return {
    background: await renderBackground(frame, layout.canvas, paths.background),
    shadow: hasShadow ? await renderShadow(layout.canvas, box, radius, paths.shadow) : null,
    chrome: layout.chrome ? await renderChrome(frame, layout.chrome.width, paths.chrome) : null,
    mask: radius > 0 ? await renderMask(size, radius, paths.mask) : null,
    image: frame.image ? await imageAsset(frame, layout.image, paths.image) : null,
  }
}
