export const logTable = (rows) => console.table(rows)

export const logInfo = (message) => console.log(`• ${message}`)

export const logStep = (stepId, message) => console.log(`  [${stepId}] ${message}`)

export const logSuccess = (message) => console.log(`✓ ${message}`)

export const logWarn = (message) => console.warn(`! ${message}`)

export const logError = (message) => console.error(`✗ ${message}`)
