import { test as base, expect } from '@playwright/test'
import http from 'node:http'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.env.S052_SMOKE_ARTIFACT_ROOT

function html(identity) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>S052 浏览器能力烟测</title><body>
<p data-testid="smoke-identity">${identity}</p>
<button type="button" id="increment">加一</button><output id="count">0</output>
<script>document.getElementById('increment').addEventListener('click', () => {
  const output = document.getElementById('count'); output.textContent = String(Number(output.textContent) + 1)
})</script></body></html>`
}

export const test = base.extend({
  ownedHttp: async ({}, use, testInfo) => {
    const events = []
    const record = (event, detail = {}) => {
      const entry = { case: testInfo.title, event, ...detail }
      events.push(entry)
      appendFileSync(join(root, 'http-events.ndjson'), JSON.stringify(entry) + '\n')
    }
    const server = http.createServer((request, response) => {
      const path = new URL(request.url, 'http://127.0.0.1').pathname
      record('http_request', { path })
      const identity = path === '/smoke' ? 's052-runtime-smoke-v1'
        : path === '/wrong-identity' ? 'wrong-runtime-fixture' : null
      response.writeHead(identity ? 200 : 404, {
        'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'
      })
      response.end(identity ? html(identity) : 'Unknown task route')
    })
    try {
      await new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(0, '127.0.0.1', resolve)
      })
      const baseURL = `http://127.0.0.1:${server.address().port}`
      record('http_ready', { baseURL })
      await use({ baseURL })
    } finally {
      try {
        server.closeAllConnections()
        if (server.listening) {
          await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
        }
        record('http_closed', { listening: server.listening })
      } catch (error) {
        record('http_cleanup_failed', { name: error.name, message: error.message })
        throw error
      } finally {
        await testInfo.attach('owned-http-events', {
          body: Buffer.from(JSON.stringify(events, null, 2)), contentType: 'application/json'
        })
      }
    }
  },

  // 上游page/browser/context仍由Playwright标准fixtures创建和销毁。
  page: async ({ page, ownedHttp }, use, testInfo) => {
    const blocked = []
    const guard = async route => {
      const url = new URL(route.request().url())
      if (url.origin === ownedHttp.baseURL && ['/smoke', '/wrong-identity'].includes(url.pathname)) {
        await route.continue()
      } else {
        blocked.push({ protocol: url.protocol, host: url.host, path: url.pathname })
        await route.abort('blockedbyclient')
      }
    }
    await page.route('**/*', guard)
    try {
      await use(page)
    } finally {
      try {
        await page.unroute('**/*', guard)
      } finally {
        await testInfo.attach('blocked-page-requests', {
          body: Buffer.from(JSON.stringify(blocked, null, 2)), contentType: 'application/json'
        })
      }
    }
  }
})

export { expect }
