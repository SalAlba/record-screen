export const overlayScript = (config) => {
  if (window !== window.top) return
  const svgNs = 'http://www.w3.org/2000/svg'
  const layer = document.createElement('div')
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: config.style.zIndex })

  const createCursor = () => {
    const svg = document.createElementNS(svgNs, 'svg')
    const path = document.createElementNS(svgNs, 'path')
    svg.setAttribute('viewBox', config.style.cursorViewBox)
    svg.setAttribute('width', config.sizes.size)
    svg.setAttribute('height', config.sizes.size)
    path.setAttribute('d', config.style.cursorPath)
    path.setAttribute('fill', config.style.cursorFill)
    path.setAttribute('stroke', config.style.cursorStroke)
    path.setAttribute('stroke-width', config.style.cursorStrokeWidth)
    svg.appendChild(path)
    Object.assign(svg.style, { position: 'absolute', left: '0', top: '0', display: 'none' })
    layer.appendChild(svg)
    return svg
  }

  const createCircle = (x, y, size, filled) => {
    const circle = document.createElement('div')
    Object.assign(circle.style, {
      position: 'absolute', left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px`,
      borderRadius: '50%', border: `${config.ring.widthPx}px solid ${config.brand}`,
      background: filled ? config.brand : 'transparent', opacity: filled ? config.style.touchOpacity : '1', boxSizing: 'border-box',
    })
    layer.appendChild(circle)
    return circle
  }

  const spawnRipple = (x, y, filled) => {
    const circle = createCircle(x, y, config.sizes.touchDotSize, filled)
    const frames = [{ transform: `scale(${config.style.rippleStartScale})` }, { transform: 'scale(1)', opacity: 0 }]
    circle.animate(frames, { duration: config.sizes.rippleMs, easing: 'ease-out' }).onfinish = () => circle.remove()
  }

  const cursor = config.cursor && !config.touch ? createCursor() : null
  const moveCursor = (event) => {
    if (!cursor) return
    cursor.style.display = 'block'
    cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`
  }
  const rippleOnMouse = (event) => cursor && spawnRipple(event.clientX, event.clientY, false)
  const dotOnTouch = (event) => [...event.changedTouches].forEach((touch) => spawnRipple(touch.clientX, touch.clientY, true))

  window.addEventListener('mousemove', moveCursor, true)
  if (!config.touch) window.addEventListener('mousedown', rippleOnMouse, true)
  if (config.touch) window.addEventListener('touchstart', dotOnTouch, true)

  const ring = config.highlight ? createCircle(0, 0, 0, false) : null
  const showHighlight = (box) => {
    if (!ring) return
    const pad = config.ring.paddingPx
    Object.assign(ring.style, {
      display: 'block', left: `${box.x - pad}px`, top: `${box.y - pad}px`,
      width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px`, borderRadius: `${pad}px`,
    })
  }
  const hideHighlight = () => {
    if (ring) ring.style.display = 'none'
  }
  hideHighlight()
  const showTouchDot = (point) => spawnRipple(point.x, point.y, true)
  window.__recordOverlay = { showHighlight, hideHighlight, showTouchDot }

  const mount = () => document.documentElement.appendChild(layer)
  if (document.readyState === 'loading') return document.addEventListener('DOMContentLoaded', mount)
  mount()
}
