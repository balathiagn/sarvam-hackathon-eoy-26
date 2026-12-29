import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { key } from './sarvam.mjs'
import { apiRouter } from './api.mjs'
const app = express()
app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'microphone=(self)',
  })
  if (
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host) ||
    (req.method === 'POST' &&
      req.headers.origin !== 'http://' + req.headers.host)
  )
    return res.sendStatus(403)
  next()
})
app.get('/status', (req, res) => res.json({ live: !!key }))
app.use('/api', apiRouter())
const dist = fileURLToPath(new URL('./dist/', import.meta.url))
app.use(express.static(dist))
app.use((err, req, res, next) =>
  res.status(400).json({ error: 'Check the format and file size.' }),
)
export const server = createServer(app)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173)
  server.listen(port, '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + port),
  )
}
