import {chromium} from '@playwright/test'
import {existsSync} from 'node:fs'
const executablePath = process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({executablePath, chromiumSandbox: true, headless: true})
try {
  const p = await browser.newPage()
  console.log(browser.version(), await p.evaluate(() => {
    const gl=document.createElement('canvas').getContext('webgl2')
    if (!gl) throw new Error('WebGL2 unavailable')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  }))
} finally { await browser.close() }
