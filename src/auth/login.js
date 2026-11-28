import { chromium } from 'playwright'
import { ACTION_TIMEOUT_MS, HEADLESS, LOGIN, PATHS } from '../constants.js'

const REQUIRED_ENV = [
  ['url', 'LOGIN_URL'],
  ['email', 'LOGIN_EMAIL'],
  ['password', 'LOGIN_PASSWORD'],
]

const assertLoginEnv = () => {
  const missing = REQUIRED_ENV.find(([key]) => !LOGIN[key])
  if (!missing) return
  throw new Error(`Login failed: ${missing[1]} is not set. Check .env.`)
}

const openLoginPage = async (page) => {
  try {
    await page.goto(LOGIN.url, { timeout: ACTION_TIMEOUT_MS })
  } catch (error) {
    throw new Error(`Login failed: could not open ${LOGIN.url}. Check LOGIN_URL in .env and your network.`, { cause: error })
  }
}

const fillField = async (page, field) => {
  try {
    await page.fill(field.selector, field.value, { timeout: ACTION_TIMEOUT_MS })
  } catch (error) {
    throw new Error(`Login failed: ${field.label} field "${field.selector}" not found or not editable on ${LOGIN.url}. Check ${field.envName} in .env.`, { cause: error })
  }
}

const clickSubmit = async (page) => {
  try {
    await page.click(LOGIN.submitSelector, { timeout: ACTION_TIMEOUT_MS })
  } catch (error) {
    throw new Error(`Login failed: submit button "${LOGIN.submitSelector}" not found on ${LOGIN.url}. Check LOGIN_SUBMIT_SELECTOR in .env.`, { cause: error })
  }
}

const waitForLeavingUrl = async (page, loginUrl) => {
  try {
    await page.waitForURL((url) => url.href !== loginUrl, { timeout: ACTION_TIMEOUT_MS })
  } catch (error) {
    throw new Error(`Login failed: page did not navigate away from ${loginUrl}. Check LOGIN_EMAIL and LOGIN_PASSWORD in .env.`, { cause: error })
  }
}

const waitForNetworkIdle = async (page) => {
  try {
    await page.waitForLoadState('networkidle', { timeout: ACTION_TIMEOUT_MS })
  } catch {
    return
  }
}

export const fillLoginForm = async (page) => {
  assertLoginEnv()
  await openLoginPage(page)
  const loginUrl = page.url()
  await fillField(page, { selector: LOGIN.emailSelector, value: LOGIN.email, label: 'email', envName: 'LOGIN_EMAIL_SELECTOR' })
  await fillField(page, { selector: LOGIN.passwordSelector, value: LOGIN.password, label: 'password', envName: 'LOGIN_PASSWORD_SELECTOR' })
  await clickSubmit(page)
  await waitForLeavingUrl(page, loginUrl)
  await waitForNetworkIdle(page)
}

const launchChromium = async () => {
  try {
    return await chromium.launch({ headless: HEADLESS })
  } catch (error) {
    throw new Error('Login failed: could not launch Chromium. Run "pnpm exec playwright install chromium".', { cause: error })
  }
}

const closeQuietly = async (browser) => {
  try {
    await browser.close()
  } catch {
    return
  }
}

export const logInAndSave = async () => {
  assertLoginEnv()
  const browser = await launchChromium()
  try {
    const context = await browser.newContext()
    const page = await context.newPage()
    await fillLoginForm(page)
    await context.storageState({ path: PATHS.auth })
    return PATHS.auth
  } finally {
    await closeQuietly(browser)
  }
}
