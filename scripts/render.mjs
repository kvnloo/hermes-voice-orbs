import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'node:http'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

assert(process.env.HERMES_DESKTOP_SRC, 'Set HERMES_DESKTOP_SRC to the exact Desktop checkout')
const out = process.env.ORB_ARTIFACTS || 'artifacts'
await mkdir(out, { recursive: true })
const { outputFiles: [script] } = await build({ entryPoints: ['scripts/gallery.js'], bundle: true, write: false, format: 'esm', alias: {
  'host-orb-adapter': resolve(process.env.HERMES_DESKTOP_SRC, 'apps/desktop/src/lib/orb-lanes-kit.ts')
} })
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice orbs</title><style>
*{box-sizing:border-box} body{margin:0;background:#14181e;color:#f0f3f5;font:14px system-ui;line-height:1.4}
main{max-width:850px;margin:auto;padding:16px} section{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid #323b46;padding-bottom:10px;overflow:clip;overflow-clip-margin:2px}
h2{grid-column:1/-1;font-size:17px;margin:14px 0 0} figure{margin:0;text-align:center;min-width:0}.orb{margin:20px auto;display:grid;place-items:center} figcaption{font-size:12px;color:#bdc8d5;text-transform:capitalize}
</style><main></main><script type="module" src="/gallery.js"></script>`
const server = createServer((request, response) => {
  if (request.url === '/gallery.js') {
    response.setHeader('Content-Type', 'text/javascript')
    response.end(script.text)
  } else if (request.url === '/') {
    response.setHeader('Content-Type', 'text/html')
    response.end(html)
  } else response.writeHead(request.url === '/favicon.ico' ? 204 : 404).end()
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const desktop = await browser.newPage({ viewport: { width: 860, height: 980 }, deviceScaleFactor: 1 })
  const errors = []
  desktop.on('pageerror', error => errors.push(error.message))
  desktop.on('response', res => { if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`) })
  desktop.on('console', line => { if (line.type() === 'error') errors.push(line.text()) })
  await desktop.goto(`http://127.0.0.1:${server.address().port}`)
  await desktop.waitForFunction(() => !!window.gallery)
  const ids = await desktop.evaluate(() => gallery.ids)
  assert.equal(new Set(ids).size, 6)
  await desktop.evaluate(() => gallery.mount(null, 72))
  await desktop.waitForFunction(() => document.querySelectorAll('figure').length === 24)
  await desktop.screenshot({ path: `${out}/all-states-desktop.png`, fullPage: true })
  const listening = desktop.locator('[data-state=listening] .orb > span').first()
  await desktop.evaluate(() => gallery.setLevel(0))
  const quiet = await listening.evaluate(el => getComputedStyle(el).transform)
  await desktop.evaluate(() => gallery.setLevel(1))
  assert.notEqual(await listening.evaluate(el => getComputedStyle(el).transform), quiet)
  await desktop.emulateMedia({ reducedMotion: 'reduce' })
  await desktop.waitForFunction(() => document.querySelector('[data-state=listening] .orb').textContent === '◉')
  const still = await listening.evaluate(el => getComputedStyle(el).transform)
  await desktop.evaluate(() => gallery.setLevel(0))
  assert.equal(await listening.evaluate(el => getComputedStyle(el).transform), still)
  assert.equal(await desktop.locator('.orb canvas, .orb svg').count(), 0)
  await desktop.screenshot({ path: `${out}/reduced-motion.png`, fullPage: true })
  await desktop.emulateMedia({ reducedMotion: 'no-preference' })
  const rates = {}
  for (const id of ids) {
    await desktop.evaluate(id => gallery.mount(id, 72), id)
    await desktop.screenshot({ path: `${out}/${id}.png`, clip: { x: 0, y: 0, width: 860, height: 160 } })
    rates[id] = await desktop.evaluate(() => new Promise(resolve => {
      const timestamps = []
      const tick = now => {
        timestamps.push(now)
        if (timestamps.length < 121) requestAnimationFrame(tick)
        else {
          const intervals = timestamps.slice(1).map((t, i) => t - timestamps[i])
          resolve({ compositorFps: Math.round(1200000 / (timestamps.at(-1) - timestamps[0])) / 10, framesOver33ms: intervals.filter(x => x > 33.5).length })
        }
      }
      requestAnimationFrame(tick)
    }))
  }
  await desktop.evaluate(() => gallery.destroy())
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await phone.goto(`http://127.0.0.1:${server.address().port}`)
  await phone.waitForFunction(() => !!window.gallery)
  await phone.evaluate(() => gallery.mount(null, 52))
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390)
  await phone.screenshot({ path: `${out}/all-states-phone-emulation.png`, fullPage: true })
  await writeFile(`${out}/render.json`, JSON.stringify({ states: 24, browser: browser.version(), softwareWebGL: true, rates, errors }, null, 2) + '\n')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
