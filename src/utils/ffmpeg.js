import { spawn } from 'node:child_process'
import { FFMPEG } from '../constants.js'
import { toPosixPath } from './files.js'

export const quotePath = (path) => `"${toPosixPath(path)}"`

const tailLines = (text) => text.trim().split('\n').slice(-FFMPEG.errorTailLines).join('\n')

const runShell = (command) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, { shell: true })
    const output = { stdout: '', stderr: '' }
    child.stdout.on('data', (chunk) => (output.stdout += chunk))
    child.stderr.on('data', (chunk) => (output.stderr += chunk))
    child.on('error', (error) => reject(new Error(`Could not start "${command.split(' ')[0]}": ${error.message}`)))
    child.on('close', (code) => {
      if (code === 0) return resolve(output)
      reject(new Error(`Command failed (exit ${code}): ${command}\n${tailLines(output.stderr)}`))
    })
  })

export const runFfmpeg = async (args) => {
  const command = [FFMPEG.bin, '-y', '-hide_banner', '-loglevel', 'error', ...args].join(' ')
  await runShell(command)
}

export const probeDuration = async (path) => {
  const args = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', quotePath(path)]
  const { stdout } = await runShell([FFMPEG.probe, ...args].join(' '))
  const seconds = Number.parseFloat(stdout)
  if (Number.isNaN(seconds)) throw new Error(`Could not read duration of ${path}. Check the file is valid media.`)
  return seconds
}
