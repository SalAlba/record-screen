import { devices } from 'playwright'
import { DEVICES, PAGE_ZOOM } from '../constants.js'

const toEven = (value) => Math.floor(value / 2) * 2

const mobileOptions = () => {
  const { defaultBrowserType, ...options } = devices[DEVICES.mobile.profile]
  return options
}

export const isTouchDevice = (job) => DEVICES[job.device].touch

const baseOptionsFor = (job) =>
  job.device === 'mobile' ? mobileOptions() : { viewport: DEVICES.desktop.viewport, deviceScaleFactor: 1 }

export const contextOptionsFor = (job) => {
  const options = baseOptionsFor(job)
  const zoom = job.pageZoom ?? PAGE_ZOOM.default
  const viewport = { width: Math.round(options.viewport.width / zoom), height: Math.round(options.viewport.height / zoom) }
  return { ...options, viewport, deviceScaleFactor: options.deviceScaleFactor * zoom }
}

export const scaleFor = (job) => contextOptionsFor(job).deviceScaleFactor ?? 1

export const videoSizeFor = (job) => {
  const { viewport } = contextOptionsFor(job)
  const scale = scaleFor(job)
  return { width: toEven(viewport.width * scale), height: toEven(viewport.height * scale) }
}
