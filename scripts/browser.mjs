import {chromium} from '@playwright/test'
import {existsSync} from 'node:fs'
export const browserPath = process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
export const softwareArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
export const base = 'http://127.0.0.1:5173'
export async function launchBrowser() {
  return chromium.launch({executablePath:browserPath,headless:true,chromiumSandbox:true,args:softwareArgs})
}
export async function localOnly(page,origin=base) {
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  await page.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===origin?r.continue():r.abort())
  return errors
}
