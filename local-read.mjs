import { execFile } from 'node:child_process'
import { InputError } from './analysis.mjs'
const models = {
  en: 'eng',
  ta: 'tam',
  hi: 'hin',
  kn: 'kan',
  te: 'tel',
  ml: 'mal',
  mr: 'mar',
  bn: 'ben',
  gu: 'guj',
  pa: 'pan',
  or: 'ori',
}
export function localRead(bytes, lang) {
  return new Promise((resolve, reject) => {
    const skip = new InputError(
      'Local scan failed. Install Tesseract with this language or upload a searchable PDF. No image was sent to Sarvam.',
    )
    const child = execFile(
      'tesseract',
      ['stdin', 'stdout', '-l', lang === 'en' ? 'eng' : models[lang] + '+eng'],
      { timeout: 45000, maxBuffer: 512000 },
      (err, out, stderr) => {
        if (err || !out.trim() || /failed loading language/i.test(stderr))
          reject(skip)
        else resolve(out.trim())
      },
    )
    child.stdin.on('error', () => reject(skip))
    child.stdin.end(bytes)
  })
}
