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
  sessionStorage.removeItem('jp-intro-seen')
  localStorage.removeItem('jp-intro-seen')
})
const recordPage = await recordContext.newPage()
await recordPage.emulateMedia({ reducedMotion: 'no-preference' })
await recordPage.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 })
await recordPage.waitForFunction(
  () => !document.documentElement.classList.contains('intro-pending'),
  { timeout: 20000 },
)
await recordPage.waitForSelector('.home-spotlight .home-video-tilt', {
  timeout: 10000,
})
await recordPage.waitForTimeout(14500)
const settled = await recordPage.evaluate(() => {
  const video = document.querySelector('.home-video')?.getBoundingClientRect()
  const book = document.querySelector('.home-book')?.getBoundingClientRect()
  const intro = getComputedStyle(document.querySelector('.intro')).display
  return {
    introDisplay: intro,
    videoBox: video
      ? { w: Math.round(video.width), h: Math.round(video.height) }
      : null,
    bookBox: book ? { w: Math.round(book.width), h: Math.round(book.height) } : null,
  }
})
report.push(`desktop settled: ${JSON.stringify(settled)}`)
const vidPath = await recordPage.video().path()
await recordContext.close()

const webmOut = path.join(outDir, 'homepage-desktop-from-load.webm')
try {
  await rename(vidPath, webmOut)
  report.push(`desktop recording: ${webmOut}`)
} catch {
  report.push(`desktop recording: ${vidPath}`)
}

const mp4Out = path.join(outDir, 'homepage-desktop-from-load.mp4')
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
await mobilePage.waitForTimeout(3000)
const mobileMeta = await mobilePage.evaluate(() => {
  const video = document.querySelector('.home-video')?.getBoundingClientRect()
  const book = document.querySelector('.home-book .book-turn')?.getBoundingClientRect()
  const iframe = document.querySelector('.home-video-player__host iframe')
  const loading = document.querySelector('.home-video-player__loading')
  const overlap =
    video && book
      ? !(
          book.left >= video.right ||
          book.top >= video.bottom ||
          book.right <= video.left ||
          book.bottom <= video.top
        )
      : false
  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    overlap,
    loadingVisible: loading ? getComputedStyle(loading).display !== 'none' : false,
    iframeSrc: iframe?.getAttribute('src')?.slice(0, 72) || 'missing',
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