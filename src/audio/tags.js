import { ELEVENLABS } from '../constants.js'

const TAG_PATTERN = /\[[^\]]*\]/g
const SPACE_PATTERN = /\s+/g
const SPACE_BEFORE_PUNCTUATION = /\s+([.,!?;:،؟])/g

export const stripTags = (text) =>
  text.replace(TAG_PATTERN, ' ').replace(SPACE_PATTERN, ' ').replace(SPACE_BEFORE_PUNCTUATION, '$1').trim()

export const textForModel = (text, model) => (model === ELEVENLABS.tagModel ? text : stripTags(text))
