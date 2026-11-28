import { devices } from 'playwright'
import { DEVICES } from '../constants.js'

const toEven = (value) => Math.floor(value / 2) * 2

const mobileOptions = () => {
  const { defaultBrowserType, ...options } = devices[DEVICES.mobile.profile]
  return options
}

export const isTouchDevice = (job) => DEVICES[job.device].touch

export const contextOptionsFor = (job) =>
  job.device === 'mobile' ? mobileOptions() : { viewport: DEVICES.desktop.viewport }

export const scaleFor = (job) => contextOptionsFor(job).deviceScaleFactor ?? 1

export const videoSizeFor = (job) => {
  const { viewport } = contextOptionsFor(job)
  const scale = scaleFor(job)
  return { width: toEven(viewport.width * scale), height: toEven(viewport.height * scale) }
}
