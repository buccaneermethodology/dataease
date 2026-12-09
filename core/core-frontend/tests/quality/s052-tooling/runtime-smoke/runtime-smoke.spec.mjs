import { test, expect } from './runtime-smoke.fixture.mjs'
import { PNG } from 'pngjs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const fingerprint = 'S052-SMOKE-IDENTITY_MISMATCH'

async function verifyIdentity(page) {
  const marker = await page.getByTestId('smoke-identity').textContent()
  if (marker !== 's052-runtime-smoke-v1') throw new Error(fingerprint)
  return marker
}

async function attachJson(testInfo, name, value) {
  await testInfo.attach(name, {
    body: Buffer.from(JSON.stringify(value, null, 2)), contentType: 'application/json'
  })
}

test('SM01 标准Chrome身份、真实点击与PNG捕获', async ({ page, browser, ownedHttp }, testInfo) => {
  const actualVersion = browser.version()
  await attachJson(testInfo, 'browser-identity', {
    playwrightVersion: require('@playwright/test/package.json').version,
    channel: 'chrome', actualVersion, metadataVersion: '158.0.8127.38',
    matchesRecordedMetadata: actualVersion === '158.0.8127.38'
  })
  expect(actualVersion.trim()).not.toBe('')
  const response = await page.goto(`${ownedHttp.baseURL}/smoke`)
  expect(response.status()).toBe(200)
  const marker = await verifyIdentity(page)
  const output = page.locator('#count')
  await expect(output).toHaveText('0')
  const before = await output.textContent()
  await page.getByRole('button', { name: '加一', exact: true }).click()
  await expect(output).toHaveText('1')
  const after = await output.textContent()
  const screenshotPath = testInfo.outputPath('sm01.png')
  const bytes = await page.screenshot({ path: screenshotPath, type: 'png', fullPage: false })
  const decoded = PNG.sync.read(bytes)
  await attachJson(testInfo, 'sm01-observations', {
    marker, httpStatus: response.status(), before, after,
    screenshotPath, screenshotBytes: bytes.length,
    screenshotSha256: createHash('sha256').update(bytes).digest('hex'),
    width: decoded.width, height: decoded.height,
    claim: 'Only browser capture and interaction capability; no visual equality or product claim'
  })
  await testInfo.attach('sm01-png', { path: screenshotPath, contentType: 'image/png' })
  expect(decoded.width).toBe(640)
  expect(decoded.height).toBe(360)
})

test('SM02 HTTP200错误身份由同一函数明确拒绝', async ({ page, ownedHttp }, testInfo) => {
  const response = await page.goto(`${ownedHttp.baseURL}/wrong-identity`)
  expect(response.status()).toBe(200)
  const marker = await page.getByTestId('smoke-identity').textContent()
  await attachJson(testInfo, 'sm02-input', { httpStatus: response.status(), marker })
  expect(marker).toBe('wrong-runtime-fixture')
  await expect(verifyIdentity(page)).rejects.toThrow(new RegExp(`^${fingerprint}$`))
  await attachJson(testInfo, 'sm02-rejection', {
    marker, fingerprint, rejectedBySameIdentityFunction: true,
    claim: 'Expected identity rejection; not a DataEase defect RED'
  })
})
