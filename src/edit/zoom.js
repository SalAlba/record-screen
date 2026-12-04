import { ZOOM } from '../constants.js'

const round = (value) => Number(value.toFixed(3))

const autoZoomFor = (step) => ({
  stepId: step.id,
  start: step.start,
  hold: ZOOM.autoHoldMs / 1000,
  scale: ZOOM.autoScale,
  box: step.box,
})

const zoomEnd = (zoom) => zoom.start + zoom.hold + 2 * ZOOM.easeSeconds

const dropOverlaps = (zooms) =>
  zooms.reduce((kept, zoom) => {
    const last = kept.at(-1)
    if (last && zoom.start < zoomEnd(last)) return kept
    return [...kept, zoom]
  }, [])

export const collectZooms = (timeline, effects) => {
  const stepZooms = timeline.zooms ?? []
  if (!effects.autoZoom) return dropOverlaps([...stepZooms].sort((a, b) => a.start - b.start))
  const zoomedIds = new Set(stepZooms.map((zoom) => zoom.stepId))
  const autoZooms = timeline.steps.filter((step) => step.box && !zoomedIds.has(step.id)).map(autoZoomFor)
  return dropOverlaps([...stepZooms, ...autoZooms].sort((a, b) => a.start - b.start))
}

const zoomWindow = (zoom) => {
  const fullAt = zoom.start + ZOOM.easeSeconds
  const outAt = fullAt + zoom.hold
  return { start: round(zoom.start), fullAt: round(fullAt), outAt: round(outAt), end: round(zoomEnd(zoom)) }
}

const easeExpression = (progress) => `(1-cos(PI*(${progress})))/2`

const progressExpression = (window) => {
  const easeIn = easeExpression(`(t-${window.start})/${ZOOM.easeSeconds}`)
  const easeOut = easeExpression(`(${window.end}-t)/${ZOOM.easeSeconds}`)
  return `if(lt(t,${window.fullAt}),${easeIn},if(lt(t,${window.outAt}),1,${easeOut}))`
}

const insideWindow = (zoom) => {
  const window = zoomWindow(zoom)
  return `between(t,${window.start},${window.end})`
}

const sumOver = (zooms, toExpression) => zooms.map((zoom) => `${insideWindow(zoom)}*${toExpression(zoom)}`).join('+')

const extraFactor = (zoom) => `${round(zoom.scale - 1)}*${progressExpression(zoomWindow(zoom))}`

const sizeExpression = (zooms, size) => `trunc(${size}*(1+${sumOver(zooms, extraFactor)})/2)*2`

const scaledSize = (zoom, size) => `trunc(${size}*(1+${extraFactor(zoom)})/2)*2`

const offsetExpression = (zooms, centerOf, size) =>
  sumOver(zooms, (zoom) => {
    const scaled = scaledSize(zoom, size)
    return `clip(${round(centerOf(zoom))}*${scaled}/${size}-${size / 2},0,${scaled}-${size})`
  })

const centerX = (zoom) => zoom.box.x + zoom.box.width / 2
const centerY = (zoom) => zoom.box.y + zoom.box.height / 2

export const buildZoomFilter = (zooms, viewport) => {
  const valid = zooms.filter((zoom) => zoom.box && zoom.scale > 1)
  if (valid.length === 0) return null
  const { width, height } = viewport
  const scale = `scale=w='${sizeExpression(valid, width)}':h='${sizeExpression(valid, height)}':eval=frame`
  const x = offsetExpression(valid, centerX, width)
  const y = offsetExpression(valid, centerY, height)
  return `${scale},crop=w=${width}:h=${height}:x='${x}':y='${y}'`
}
