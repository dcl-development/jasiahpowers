import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright'

const ORIGIN = process.env.CAPTURE_ORIGIN || 'http://localhost:3000'
const OUT_DIR = process.env.CAPTURE_OUT || '/opt/cursor/artifacts'

async function capture(viewport, filename) {
  const browser = await chromium.launch()
  const page = await browser.newPage({viewport})
  await page.goto(`${ORIGIN}/hub-preview`, {waitUntil: 'networkidle', timeout: 120_000})
  await page.waitForTimeout(4000)
  await page.screenshot({path: join(OUT_DIR, filename), fullPage: true})
  await browser.close()
}

async function captureShopForm() {
  const browser = await chromium.launch()
  const page = await browser.newPage({viewport: {width: 1280, height: 900}})
  await page.goto(`${ORIGIN}/shop-schema-preview`, {
    waitUntil: 'networkidle',
    timeout: 120_000,
  })
  await page.waitForTimeout(5000)
  await page.screenshot({path: join(OUT_DIR, 'studio-shop-form-no-viewer-labels.png'), fullPage: true})
  await browser.close()
}

await mkdir(OUT_DIR, {recursive: true})
await capture({width: 390, height: 844}, 'studio-hub-390.png')
await capture({width: 1280, height: 900}, 'studio-hub-1280.png')
await captureShopForm()
console.log('Saved screenshots to', OUT_DIR)