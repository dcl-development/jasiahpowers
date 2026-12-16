import { chromium } from 'playwright'
import { mkdir, rename } from 'node:fs/promises'
import path from 'node:path'

const base = process.argv[2] || 'http://localhost:3004'
const outDir = '/opt/cursor/artifacts'
await mkdir(outDir, { recursive: true })

async function record(viewport, label) {
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: outDir, size: viewport },
  })
  await context.addInitScript(() => {
    try {
      sessionStorage.removeItem('jp-intro-seen')
    } catch {
      /* ignore */
    }
  })
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(`${base}/`, { waitUntil: 'networkidle', timeout: 120000 })
  await page.waitForTimeout(6500)
  const video = page.video()
  await context.close()
  const webm = path.join(outDir, `homepage-intro-${label}.webm`)
  if (video) {
    try {
      await rename(await video.path(), webm)
    } catch {
      /* keep default path */
    }
  }
  const { execSync } = await import('node:child_process')
  const mp4 = path.join(outDir, `homepage-intro-${label}.mp4`)
  try {
    execSync(
      `ffmpeg -y -i "${webm}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${mp4}"`,
      { stdio: 'ignore' },
    )
    console.log('wrote', mp4)
  } catch {
    console.log('wrote', webm)
  }
}

const browser = await chromium.launch({ headless: true })
await record({ width: 390, height: 844 }, 'mobile-390')
await record({ width: 1280, height: 800 }, 'desktop')
await browser.close()