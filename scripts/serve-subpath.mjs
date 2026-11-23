// 子路径托管冒烟测试：把 dist 挂到 /resume/ 下，验证相对 base 的产物在非根路径也能直接打开。
// 用法：node scripts/serve-subpath.mjs  然后
//       APP_URL=http://localhost:4180/resume/ node scripts/verify-desktop.mjs
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.env.DIST_DIR || fileURLToPath(new URL('../dist', import.meta.url))
const PREFIX = (process.env.MOUNT_PREFIX || '/resume').replace(/\/$/, '')
const PORT = Number(process.env.PORT || 4180)
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (!url.pathname.startsWith(PREFIX)) {
    res.writeHead(404).end('outside mount')
    return
  }
  let rel = decodeURIComponent(url.pathname.slice(PREFIX.length)) || '/'
  if (rel.endsWith('/')) rel += 'index.html'
  const file = join(ROOT, normalize(rel).replace(/^(\.\.[/\\])+/, ''))
  try {
    const s = await stat(file)
    const target = s.isDirectory() ? join(file, 'index.html') : file
    const body = await readFile(target)
    res.writeHead(200, { 'Content-Type': TYPES[extname(target)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
}).listen(PORT, () => console.log(`subpath server on http://localhost:${PORT}${PREFIX}/`))