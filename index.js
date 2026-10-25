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
    const port = Number(args[1] || process.env.PORT || 3000)
    startServer(port)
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
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  })
  res.end(JSON.stringify(payload, null, 2))
}

function startServer (port) {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(200, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      })
      res.end()
      return
    }

    const url = new URL(req.url, 'http://localhost')

    if (req.method !== 'GET') {
      sendJson(res, 405, { success: false, error: 'Only GET is supported' })
      return
    }

    if (url.pathname === '/health') {
      sendJson(res, 200, { success: true, status: 'ok' })
      return
    }

    if (url.pathname === '/api/player') {
      const name = url.searchParams.get('name') || url.searchParams.get('q')
      if (!name) {
        sendJson(res, 400, { success: false, error: 'Missing name or q parameter' })
        return
      }
      try {
        const result = await queryPlayer(name)
        sendJson(res, 200, { success: true, data: result })
      } catch (err) {
        sendJson(res, 500, { success: false, error: 'Query failed', details: String(err) })
      }
      return
    }

    if (url.pathname === '/api/leaderboard') {
      try {
        const list = await queryLeaderboard()
        sendJson(res, 200, { success: true, data: list })
      } catch (err) {
        sendJson(res, 500, { success: false, error: 'Leaderboard failed', details: String(err) })
      }
      return
    }

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Hunt Plugin Public Edition\n\nAvailable endpoints:\n- /health\n- /api/player?name=xxx\n- /api/leaderboard\n')
  })

  server.listen(port, () => {
    console.log(`Hunt API server running on http://localhost:${port}`)
  })
}

runCli().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
