import { chromium } from 'playwright'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const base =
  process.argv[2] ||
  process.env.HOME_CAPTURE_URL ||
  'https://jasiahpowers-git-lurk-homepage-video-frame-1ffd-dcldev.vercel.app'
const outDir = '/opt/cursor/artifacts'
const report = []

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  args: ['--disable-blink-features=AutomationControlled'],
})

const recordContext = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: outDir, size: { width: 1280, height: 800 } },
})
await recordContext.addInitScript(() => {
  sessionStorage.setItem('jp-intro-seen', '1')
})
const recordPage = await recordContext.newPage()
await recordPage.emulateMedia({ reducedMotion: 'no-preference' })
await recordPage.goto(base, { waitUntil: 'networkidle', timeout: 120000 })
await recordPage.waitForSelector('.home-spotlight .home-video-tilt', {
  timeout: 15000,
})
await recordPage.waitForTimeout(9000)
const settled = await recordPage.evaluate(() => {
  const video = document.querySelector('.home-video')?.getBoundingClientRect()
  const book = document.querySelector('.home-book')?.getBoundingClientRect()
  return {
    videoBox: video
      ? { w: Math.round(video.width), h: Math.round(video.height) }
      : null,
    bookBox: book ? { w: Math.round(book.width), h: Math.round(book.height) } : null,
  }
})
report.push(`desktop settled: ${JSON.stringify(settled)}`)
const vidPath = await recordPage.video().path()
await recordContext.close()

const webmOut = path.join(outDir, 'homepage-desktop-settled-idle.webm')
const mp4Out = path.join(outDir, 'homepage-desktop-settled-idle.mp4')
try {
  await rename(vidPath, webmOut)
  report.push(`desktop recording: ${webmOut}`)
} catch {
  report.push(`desktop recording: ${vidPath}`)
}

try {
  const { execSync } = await import('node:child_process')
  execSync(
    `ffmpeg -y -i "${webmOut}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${mp4Out}"`,
    { stdio: 'ignore' },
  )
  report.push(`desktop mp4: ${mp4Out}`)
} catch {
  report.push('desktop mp4: ffmpeg skipped')
}

const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
})
await mobileContext.addInitScript(() => {
  sessionStorage.setItem('jp-intro-seen', '1')
})
const mobilePage = await mobileContext.newPage()
await mobilePage.emulateMedia({ reducedMotion: 'no-preference' })
await mobilePage.goto(base, { waitUntil: 'networkidle', timeout: 120000 })
await mobilePage.waitForTimeout(2500)
const mobileMeta = await mobilePage.evaluate(() => {
  const video = document.querySelector('.home-video')?.getBoundingClientRect()
  const book = document.querySelector('.home-book .book-turn')?.getBoundingClientRect()
  const reel = document.querySelector('.reel-section')?.getBoundingClientRect()
  const overlap =
    video && book
      ? !(
          book.left >= video.right - 8 ||
          book.top >= video.bottom - 8 ||
          book.right <= video.left ||
          book.bottom <= video.top
        )
      : false
  const bookOverReel = book && reel ? book.bottom > reel.top + 4 : false
  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    videoW: video ? Math.round(video.width) : 0,
    spotlightH: document.querySelector('.home-spotlight')?.getBoundingClientRect().height,
    overlap,
    bookOverReel,
  }
})
report.push(`mobile: ${JSON.stringify(mobileMeta)}`)
await mobilePage.screenshot({
  path: path.join(outDir, 'homepage-mobile-390-collage.png'),
  fullPage: false,
})
await mobileContext.close()
await browser.close()

await writeFile(path.join(outDir, 'youtube-embed-check.txt'), `${report.join('\n')}\n`)
console.log(report.join('\n'))