import { ELEVENLABS } from '../constants.js'

const buildRequest = (text, model) => ({
  method: 'POST',
  headers: { 'xi-api-key': ELEVENLABS.apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
  body: JSON.stringify({ text, model_id: model }),
})

export const synthesizeSpeech = async ({ text, voiceId, model }) => {
  const response = await fetch(`${ELEVENLABS.apiUrl}/${encodeURIComponent(voiceId)}`, buildRequest(text, model))
  if (!response.ok) {
    const body = await response.text()
    throw new Error(`ElevenLabs request failed (HTTP ${response.status}): ${body}`)
  }
  return Buffer.from(await response.arrayBuffer())
}
