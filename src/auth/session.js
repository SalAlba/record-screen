import { statSync } from 'node:fs'
import { PATHS, SESSION_MAX_AGE_MS } from '../constants.js'
import { fileExists } from '../utils/files.js'
import { logInAndSave } from './login.js'

export const isSessionFresh = (path) => {
  if (!fileExists(path)) return false
  return Date.now() - statSync(path).mtimeMs < SESSION_MAX_AGE_MS
}

export const ensureSession = async () => {
  if (isSessionFresh(PATHS.auth)) return PATHS.auth
  return logInAndSave()
}
