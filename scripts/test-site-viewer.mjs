import {launchBrowser} from './browser.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const b=await launchBrowser()
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  const err=[]
  p.on('pageerror', e=>err.push(e.message))
  p.on('console',e=>{if(e.type()==='error')err.push(e.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url())})
  await p.context().setOffline(true)
  await p.setContent(await readFile(process.argv[2]||'.work/TimeMachineSeoul-GIS.html','utf8'))
  const open=async()=>{await p.locator('#site[open]').waitFor({timeout:10000});await p.evaluate(()=>document.fonts.ready)}
  await open()
  const snap=async name=>{
    if(process.env.VIEWER_CAPTURE!=='1')return
    await p.waitForTimeout(700)
    await p.screenshot({animations:'disabled'})
    await p.screenshot({path:'.work/offline-'+name+'.jpg',animations:'disabled'})
  }
  await snap('desktop')
  await p.click('[data-do=plate]');await snap('plate')
  await p.locator('.s-chart').click()
  const pin=()=>p.locator('.s-chart').getAttribute('data-pin')
  const xy=await pin()
  for (const i of [4,3,2,1,0]) {
    await p.click('[data-when="'+i+'"]')
    assert.equal(xy,await pin())
  }
  await p.setViewportSize({width:320,height:640})
  await snap('phone')
  await p.click('[data-do=plate]')
  await p.click('#site details:last-child summary')
  const geo=await p.evaluate(async()=>await (await fetch(document.querySelector('#site a[download$=geojson]').href)).json())
  assert.equal(geo.features.length,10)
  assert.equal(geo.features[2].properties.evidence_status,'illustrative')
  if(process.argv[3])await writeFile(process.argv[3],JSON.stringify(geo,null,2)+'\n')
  const data=await p.evaluate(async()=>JSON.parse(await (await fetch(document.querySelector('#site a[download]').href)).text()))
  assert.equal(Object.keys(data.nodes).length,6)
  await p.keyboard.press('Escape')
  await p.click('#reopen')
  await open()
  await p.click('[data-do=wide]')
  await snap('wide')
  console.log(xy,'offline document opened and reopened, 5 periods, OSM JSON, 320 + 1440',err)
  assert.deepEqual(err,[])
}finally{await b.close()}
