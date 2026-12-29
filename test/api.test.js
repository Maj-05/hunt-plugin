import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import http from 'node:http'

const args = ['-r', './test/upstream.cjs', 'index.js']
const cli = (...input) => spawnSync(process.execPath, [...args, ...input], { encoding: 'utf8', timeout: 5000 })

test('CLI queries and invalid ports', () => {
  for (const command of [['Test User'], ['player', 'Test', 'User'], ['query', 'Test User'], ['leaderboard']]) {
    const result = cli(...command)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Test User/)
  }
  for (const port of ['', '0', '-1', '65536', '1e4', '3.5', 'abc']) {
    const result = cli('server', port)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Invalid port/)
  }
})

for (const custom of [false, true]) {
  test(custom ? 'explicit host and leaderboard failure' : 'default API', { timeout: 10000 }, async t => {
    const host = custom ? '127.0.0.2' : '127.0.0.1'
    const probe = createServer().listen(0, host)
    await once(probe, 'listening')
    const { port } = probe.address()
    await new Promise(resolve => probe.close(resolve))
    const child = spawn(process.execPath, [...args, 'server'], {
      env: { PORT: String(port), ...(custom && { HUNT_HOST: host, FAIL_BOARD: '1' }) }
    })
    t.after(() => child.kill())
    const [output] = await once(child.stdout, 'data')
    const base = 'http://' + host + ':' + port
    assert.ok(output.toString().includes(base))
    const check = async (path, status, method = 'GET') => {
      const response = await fetch(base + path, { method })
      assert.equal(response.status, status, path)
      const body = await response.text()
      assert.doesNotMatch(body, /private fixture|details/)
      return body
    }
    if (custom) {
      await check('/api/leaderboard', 502)
    } else {
      await check('/', 200)
      await check('/unknown', 404)
      await check('/health', 405, 'POST')
      await check('/api/player', 200, 'OPTIONS')
      for (const suffix of ['', '?name=+', '?q=%09']) await check('/api/player' + suffix, 400)
      for (const key of ['name', 'q']) {
        const body = await check('/api/player?' + key + '=+Test+User+', 200)
        assert.equal(JSON.parse(body).data.name, 'Test User')
      }
      assert.equal(JSON.parse(await check('/api/leaderboard', 200)).data[0].name, 'Test User')
      await check('/api/player?q=fail', 502)
      const req = http.get({ host, port, path: '//[' })
      const [res] = await once(req, 'response')
      res.resume()
      assert.equal(res.statusCode, 400)
    }
    assert.equal(JSON.parse(await check('/health', 200)).status, 'ok')
  })
}
