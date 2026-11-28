import { dirname } from 'node:path'
import { chromium } from 'playwright'
import { HEADLESS } from '../constants.js'
import { ensureDir } from '../utils/files.js'

const pageHtml = (body, size) =>
  `<!doctype html><html><head><style>html,body{margin:0;width:${size.width}px;height:${size.height}px;overflow:hidden;background:transparent}</style></head><body>${body}</body></html>`

export const shootHtml = async (body, size, path) => {
  await ensureDir(dirname(path))
  const browser = await chromium.launch({ headless: HEADLESS })
  try {
    const page = await browser.newPage({ viewport: size })
    await page.setContent(pageHtml(body, size), { waitUntil: 'load' })
    await page.screenshot({ path, omitBackground: true })
    return path
  } finally {
    await browser.close()
  }
}
