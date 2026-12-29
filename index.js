import http from 'node:http'
import { queryPlayer, queryLeaderboard, formatPlayer, formatLeaderboard } from './hunt_query.js'

function printUsage () {
  console.log(`Hunt Plugin Public Edition

Usage:
  node index.js "PLAYER_NAME"
  node index.js player "PLAYER_NAME"
  node index.js leaderboard
  node index.js server [PORT]

Examples:
  node index.js "Bowie"
  node index.js player "SteamID or name"
  node index.js leaderboard
  node index.js server 3000
`)
}

async function runCli () {
  const args = process.argv.slice(2)
  if (!args.length || args[0] === '-h' || args[0] === '--help') {
    printUsage()
    return
  }

  const cmd = args[0]

  if (cmd === 'leaderboard') {
    const list = await queryLeaderboard()
    console.log(formatLeaderboard(list))
    return
  }

  if (cmd === 'server') {
    const port = args[1] ?? process.env.PORT ?? '3000'
    if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
      console.error('Invalid port (expected 1-65535)')
      process.exitCode = 1
      return
    }
    startServer(Number(port), process.env.HUNT_HOST?.trim() || '127.0.0.1')
    return
  }

  const query = (cmd === 'player' || cmd === 'query') ? args.slice(1).join(' ') : args.join(' ')
  if (!query.trim()) {
    printUsage()
    return
  }

  const result = await queryPlayer(query)
  console.log(formatPlayer(result))
}

function sendJson (res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  })
  res.end(body)
}

async function handleRequest (req, res) {
  let url
  try {
    url = new URL(req.url, 'http://localhost')
  } catch {
    return sendJson(res, 400, { success: false, error: 'Invalid URL' })
  }

  if (!['/', '/health', '/api/player', '/api/leaderboard'].includes(url.pathname)) {
    return sendJson(res, 404, { success: false, error: 'Not found' })
  }
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200)
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS')
    return sendJson(res, 405, { success: false, error: 'Only GET is supported' })
  }
  if (url.pathname === '/health') {
    return sendJson(res, 200, { success: true, status: 'ok' })
  }
  if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Hunt Plugin Public Edition\n\nAvailable endpoints:\n- /health\n- /api/player?name=xxx\n- /api/leaderboard\n')
    return
  }

  const player = url.pathname === '/api/player'
  const name = url.searchParams.get('name')?.trim() || url.searchParams.get('q')?.trim()
  if (player && !name) {
    return sendJson(res, 400, { success: false, error: 'Missing name or q parameter' })
  }

  let data
  try {
    data = player ? await queryPlayer(name) : await queryLeaderboard()
  } catch {
    return sendJson(res, 502, { success: false, error: player ? 'Query failed' : 'Leaderboard failed' })
  }
  sendJson(res, 200, { success: true, data })
}

function startServer (port, host) {
  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch(() => {
      if (res.headersSent) return res.destroy()
      sendJson(res, 500, { success: false, error: 'Internal server error' })
    })
  })
  server.on('error', () => {
    console.error('Unable to start HTTP server')
    process.exitCode = 1
  })
  server.listen(port, host, () => {
    const address = host.includes(':') ? `[${host}]` : host
    console.log(`Hunt API server running on http://${address}:${port}`)
  })
}

runCli().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
