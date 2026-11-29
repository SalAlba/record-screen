import { INSPECT } from '../constants.js'
import { getActionName, runAction } from '../record/actions.js'
import { centerOf } from '../record/cursor.js'
import { applyWaits } from '../record/modifiers.js'
import { restoreCursor } from '../record/pointer.js'
import { targetSelectorOf } from '../record/targets.js'
import { logStep } from '../utils/log.js'

const waitForNetworkIdle = async (page) => {
  try {
    await page.waitForLoadState('networkidle', { timeout: INSPECT.settleTimeoutMs })
  } catch {
    return
  }
}

export const waitForSettle = async (page) => {
  await waitForNetworkIdle(page)
  await page.waitForTimeout(INSPECT.settleDelayMs)
}

const createContext = (session, job) => ({
  page: session.page,
  job,
  session,
  cursor: centerOf({ x: 0, y: 0, ...session.page.viewportSize() }),
  now: () => 0,
  markClick: () => {},
  markKey: () => {},
})

const replayStep = async (ctx, step) => {
  logStep(step.id, `${getActionName(step)} (replay)`)
  try {
    await runAction(ctx, step)
    await restoreCursor(ctx)
    await applyWaits(ctx, { ...step, pause: 0 })
    await waitForSettle(ctx.page)
  } catch (error) {
    const reason = error.message.split('\n')[0]
    throw new Error(`Replay failed at step "${step.id}" (${getActionName(step)} ${targetSelectorOf(step) ?? ''}): ${reason}\nCheck the selector of this step.`, { cause: error })
  }
}

export const replaySteps = async (session, job) => {
  const ctx = createContext(session, job)
  for (const step of job.steps) await replayStep(ctx, step)
}
